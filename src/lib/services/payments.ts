import "server-only";
import { after } from "next/server";
import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email/mailer";
import { orderConfirmationEmail } from "@/lib/email/templates";
import {
  fetchLatestPaymentForOrder,
  isMercadoPagoEnabled,
  type MercadoPagoPayment,
} from "@/lib/payments/mercadopago";

/**
 * Aplica el resultado de un pago aprobado al pedido.
 * Idempotente: el webhook, la página de retorno y el cron pueden llamarla
 * varias veces; solo la primera cambia el estado y envía el correo.
 */
export async function applyApprovedPayment({
  orderId,
  method,
  transactionId,
}: {
  orderId: string;
  method: PaymentMethod;
  transactionId: string;
}): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, user: { select: { email: true } } },
  });
  if (!order) return;

  // Pago que llegó después de cancelar el pedido (stock ya liberado):
  // se registra para que el admin reembolse o reactive manualmente.
  if (order.status === OrderStatus.CANCELLED) {
    const { count } = await prisma.order.updateMany({
      where: { id: orderId, paymentStatus: { not: PaymentStatus.APPROVED } },
      data: {
        paymentStatus: PaymentStatus.APPROVED,
        paymentMethod: method,
        paymentRef: transactionId,
        notes: `${order.notes ? `${order.notes}\n` : ""}⚠️ Pago ${transactionId} aprobado DESPUÉS de cancelar el pedido: reembolsar o reactivar.`,
      },
    });
    if (count > 0) console.warn(`[pagos] pago aprobado para el pedido cancelado #${order.number}`);
    return;
  }

  const { count } = await prisma.order.updateMany({
    where: { id: orderId, paymentStatus: { not: PaymentStatus.APPROVED } },
    data: {
      paymentStatus: PaymentStatus.APPROVED,
      status: order.status === OrderStatus.PENDING ? OrderStatus.PAID : order.status,
      paymentMethod: method,
      paymentRef: transactionId,
    },
  });

  if (count > 0) {
    const confirmed = {
      ...order,
      paymentStatus: PaymentStatus.APPROVED,
      status: order.status === OrderStatus.PENDING ? OrderStatus.PAID : order.status,
      paymentMethod: method,
    };
    after(() => sendEmail(orderConfirmationEmail(order.user.email, confirmed)));
  }
}

/** Tipo de pago de Mercado Pago → método guardado en el pedido (para reportes). */
function methodFromMercadoPago(paymentTypeId: string | undefined): PaymentMethod {
  if (paymentTypeId === "credit_card" || paymentTypeId === "debit_card" || paymentTypeId === "prepaid_card") {
    return PaymentMethod.CARD;
  }
  if (paymentTypeId === "bank_transfer") return PaymentMethod.PSE;
  return PaymentMethod.MERCADOPAGO;
}

/**
 * Aplica un pago de Mercado Pago (ya leído de su API) al pedido de su
 * external_reference.
 *
 * - approved            → pedido PAGADO + correo de confirmación.
 * - rejected/cancelled  → pago RECHAZADO; el stock sigue reservado para que el
 *                         cliente reintente desde "Mis pedidos" hasta que el
 *                         cron cancele el pedido.
 * - refunded/charged_back → pago REEMBOLSADO (el estado del envío lo decide el admin).
 * - pending/in_process  → sin cambios (p. ej. PSE esperando al banco).
 */
export async function applyMercadoPagoPayment(payment: MercadoPagoPayment): Promise<void> {
  if (!payment.external_reference) return;

  const order = await prisma.order.findUnique({
    where: { id: payment.external_reference },
    select: { id: true, number: true, total: true, paymentStatus: true },
  });
  if (!order) return;

  // Defensa: el monto cobrado debe coincidir con el total del pedido
  if (payment.currency_id !== "COP" || Math.round(payment.transaction_amount) !== Math.round(Number(order.total))) {
    console.error(
      `[mercadopago] monto no coincide en el pedido #${order.number}: ${payment.transaction_amount} ${payment.currency_id} vs ${order.total}`,
    );
    return;
  }

  const method = methodFromMercadoPago(payment.payment_type_id);
  const transactionId = `MP-${payment.id}`;

  switch (payment.status) {
    case "approved":
      await applyApprovedPayment({ orderId: order.id, method, transactionId });
      return;

    case "rejected":
    case "cancelled":
      // Solo si no hay ya un pago aprobado (un reintento pudo aprobarse antes)
      await prisma.order.updateMany({
        where: { id: order.id, paymentStatus: PaymentStatus.PENDING },
        data: { paymentStatus: PaymentStatus.DECLINED, paymentMethod: method, paymentRef: transactionId },
      });
      return;

    case "refunded":
    case "charged_back":
      await prisma.order.updateMany({
        where: { id: order.id, paymentRef: transactionId },
        data: { paymentStatus: PaymentStatus.REFUNDED },
      });
      return;

    default:
      return; // pending / in_process / authorized / in_mediation: esperar
  }
}

/**
 * Sincroniza un pedido sin pago aprobado consultando a Mercado Pago por su
 * external_reference. Cubre webhooks perdidos o demorados.
 */
export async function syncPendingPayment(orderId: string): Promise<void> {
  if (!isMercadoPagoEnabled()) return;
  const payment = await fetchLatestPaymentForOrder(orderId);
  if (payment) await applyMercadoPagoPayment(payment);
}
