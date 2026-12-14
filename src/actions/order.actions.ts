"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendEmail } from "@/lib/email/mailer";
import { NOTIFIABLE_STATUSES, orderConfirmationEmail, orderStatusEmail } from "@/lib/email/templates";
import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/auth-guards";
import { getSiteConfig } from "@/lib/queries/site-config";
import { checkoutSchema, type CheckoutInput } from "@/lib/validations/checkout";
import { processMockPayment } from "@/lib/payments/mock-gateway";
import { createPreference, isMercadoPagoEnabled } from "@/lib/payments/mercadopago";
import { ORDER_HOLD_HOURS } from "@/lib/services/orders";
import { syncPendingPayment } from "@/lib/services/payments";
import { claimCouponUse, computeDiscount, CouponError, findValidCoupon, releaseCouponUse } from "@/lib/services/coupons";
import { notifyLowStock } from "@/lib/services/stock-alerts";

type PlaceOrderResult =
  | { ok: true; orderId: string; orderNumber: number; redirectUrl?: string }
  | { ok: false; message: string };

class CheckoutError extends Error {}

/**
 * Crea un pedido a partir del carrito del cliente.
 *  1. Valida el input (nunca confiamos en precios enviados por el cliente).
 *  2. En una transacción: relee precios/stock de BD, valida y reserva el cupón,
 *     descuenta stock y crea el pedido.
 *  3. Con Mercado Pago configurado, devuelve la URL de pago (el estado lo
 *     confirma el webhook); si no, procesa el pago simulado y actualiza el estado.
 */
export async function placeOrderAction(input: CheckoutInput): Promise<PlaceOrderResult> {
  const user = await requireUser();

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }
  const { items, address, saveAddress, couponCode } = parsed.data;
  const config = await getSiteConfig();
  const mercadoPago = isMercadoPagoEnabled();
  // Con Mercado Pago el cliente elige el medio allá; se ajusta al aprobarse el pago
  const paymentMethod = mercadoPago ? PaymentMethod.MERCADOPAGO : parsed.data.paymentMethod;

  let order;
  try {
    order = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: items.map((i) => i.productId) }, isActive: true },
        include: { images: { orderBy: { position: "asc" }, take: 1 } },
      });

      let subtotal = new Prisma.Decimal(0);
      const orderItems = items.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) throw new CheckoutError("Un producto del carrito ya no está disponible.");
        subtotal = subtotal.add(product.price.mul(item.quantity));
        return {
          productId: product.id,
          title: product.title,
          sku: product.sku,
          imageUrl: product.images[0]?.url ?? null,
          unitPrice: product.price,
          quantity: item.quantity,
        };
      });

      // Descuento atómico de stock: solo actualiza si hay unidades suficientes
      for (const item of items) {
        const { count } = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (count === 0) {
          const title = products.find((p) => p.id === item.productId)?.title;
          throw new CheckoutError(`Stock insuficiente para "${title}".`);
        }
      }

      // Cupón: se valida contra el subtotal real y se reserva un uso (atómico)
      const coupon = couponCode ? await findValidCoupon(tx, couponCode, user.id, subtotal) : null;
      const discount = coupon ? computeDiscount(coupon, subtotal) : new Prisma.Decimal(0);
      if (coupon) await claimCouponUse(tx, coupon);

      // El envío gratis se evalúa sobre el subtotal de productos (antes del descuento)
      const freeShipping =
        config.freeShippingThreshold && subtotal.gte(config.freeShippingThreshold);
      const shippingFee = freeShipping ? new Prisma.Decimal(0) : config.flatShippingFee;

      if (saveAddress) {
        await tx.address.create({ data: { ...address, userId: user.id } });
      }

      return tx.order.create({
        data: {
          userId: user.id,
          paymentMethod,
          subtotal,
          discount,
          couponId: coupon?.id ?? null,
          couponCode: coupon?.code ?? null,
          shippingFee,
          total: subtotal.sub(discount).add(shippingFee),
          shippingAddress: address,
          items: { create: orderItems },
        },
      });
    });
  } catch (error) {
    if (error instanceof CheckoutError || error instanceof CouponError) {
      return { ok: false, message: error.message };
    }
    console.error(error);
    return { ok: false, message: "No se pudo crear el pedido. Intenta de nuevo." };
  }

  after(() => notifyLowStock(items));

  // Pasarela real: el cliente paga en Mercado Pago y el webhook marca el pedido como pagado.
  // El correo de confirmación se envía al aprobarse el pago (applyApprovedPayment).
  if (mercadoPago) {
    try {
      const redirectUrl = await createOrderPaymentUrl(order.id);
      revalidatePath("/admin/pedidos");
      return { ok: true, orderId: order.id, orderNumber: order.number, redirectUrl };
    } catch (error) {
      console.error(error);
      // El pedido existe con el stock reservado: el cliente puede reintentar desde su cuenta
      return {
        ok: false,
        message: `Creamos tu pedido #${order.number}, pero no pudimos conectar con Mercado Pago. Intenta pagarlo desde "Mis pedidos" en unos minutos.`,
      };
    }
  }

  // Pago simulado (modo demostración, sin MP_ACCESS_TOKEN)
  const payment = await processMockPayment({
    amount: Number(order.total),
    method: paymentMethod,
    reference: order.id,
  });

  const finalOrder = await prisma.order.update({
    where: { id: order.id },
    data: payment.approved
      ? { paymentStatus: PaymentStatus.APPROVED, status: OrderStatus.PAID, paymentRef: payment.transactionId }
      : { paymentStatus: PaymentStatus.DECLINED, paymentRef: payment.transactionId },
    include: { items: true },
  });

  // after(): el correo se envía DESPUÉS de responder, sin hacer esperar al cliente
  if (user.email) {
    const to = user.email;
    after(() => sendEmail(orderConfirmationEmail(to, finalOrder)));
  }

  revalidatePath("/cuenta");
  revalidatePath("/admin/pedidos");
  return { ok: true, orderId: order.id, orderNumber: order.number };
}

/** URL de Checkout Pro para un pedido (nueva preferencia en cada intento). */
async function createOrderPaymentUrl(orderId: string): Promise<string> {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { items: true, user: { select: { email: true, name: true } } },
  });
  return createPreference({
    orderId: order.id,
    orderNumber: order.number,
    total: Number(order.total),
    description: order.items.map((i) => `${i.quantity} × ${i.title}`).join(", "),
    payer: { email: order.user.email, name: order.user.name ?? undefined },
    baseUrl: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
    // El enlace vence cuando el cron libera el stock del pedido
    expiresInHours: Math.max(
      0.25,
      ORDER_HOLD_HOURS - (Date.now() - order.createdAt.getTime()) / 3_600_000,
    ),
  });
}

/**
 * Cliente: reintenta el pago de un pedido pendiente (pago rechazado, ventana
 * cerrada…). Antes verifica con Mercado Pago que no se haya pagado ya.
 */
export async function payOrderAction(formData: FormData) {
  const user = await requireUser();
  const orderId = String(formData.get("orderId") ?? "");
  if (!isMercadoPagoEnabled()) redirect(`/cuenta/pedidos/${orderId}`);

  await syncPendingPayment(orderId);
  const order = await prisma.order.findFirst({ where: { id: orderId, userId: user.id } });
  if (!order || order.status !== OrderStatus.PENDING || order.paymentStatus === PaymentStatus.APPROVED) {
    redirect(`/cuenta/pedidos/${orderId}`);
  }

  let url: string;
  try {
    url = await createOrderPaymentUrl(order.id);
  } catch (error) {
    console.error(error);
    redirect(`/cuenta/pedidos/${orderId}?pago=error`);
  }
  redirect(url);
}

const previewCouponSchema = z.object({
  code: z.string().trim().min(1, "Escribe un código").max(40),
  items: checkoutSchema.shape.items,
});

export type CouponPreview =
  | { ok: true; code: string; discount: number; description: string | null }
  | { ok: false; message: string };

/**
 * Vista previa del cupón en el checkout. Recalcula el subtotal con los
 * precios de BD; el valor definitivo se vuelve a validar al crear el pedido.
 */
export async function previewCouponAction(input: z.input<typeof previewCouponSchema>): Promise<CouponPreview> {
  const user = await requireUser();
  const parsed = previewCouponSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const products = await prisma.product.findMany({
    where: { id: { in: parsed.data.items.map((i) => i.productId) }, isActive: true },
    select: { id: true, price: true },
  });
  const subtotal = parsed.data.items.reduce((sum, item) => {
    const price = products.find((p) => p.id === item.productId)?.price;
    return price ? sum.add(price.mul(item.quantity)) : sum;
  }, new Prisma.Decimal(0));

  try {
    const coupon = await findValidCoupon(prisma, parsed.data.code, user.id, subtotal);
    return {
      ok: true,
      code: coupon.code,
      discount: Number(computeDiscount(coupon, subtotal)),
      description: coupon.description,
    };
  } catch (error) {
    if (error instanceof CouponError) return { ok: false, message: error.message };
    throw error;
  }
}

const updateStatusSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(OrderStatus),
  carrier: z.string().trim().optional(),
  trackingNumber: z.string().trim().optional(),
});

/** Admin: actualiza el estado de envío de un pedido. */
export async function updateOrderStatusAction(formData: FormData) {
  await requireAdmin();
  const parsed = updateStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const { orderId, status, carrier, trackingNumber } = parsed.data;

  const { previousStatus, updated } = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true },
    });

    // Al cancelar, devolvemos el stock (solo una vez)
    const restock =
      status === OrderStatus.CANCELLED && current.status !== OrderStatus.CANCELLED;
    if (restock) {
      await releaseCouponUse(tx, current.couponId);
      for (const item of current.items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status,
        carrier: carrier || null,
        trackingNumber: trackingNumber || null,
      },
      include: { user: { select: { email: true } } },
    });
    return { previousStatus: current.status, updated };
  });

  // Notifica al cliente solo si el estado cambió y es relevante para él
  if (status !== previousStatus && NOTIFIABLE_STATUSES.includes(status)) {
    const email = orderStatusEmail(updated.user.email, updated);
    if (email) after(() => sendEmail(email));
  }

  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${orderId}`);
}
