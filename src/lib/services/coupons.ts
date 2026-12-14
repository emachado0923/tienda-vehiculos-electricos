import "server-only";
import { OrderStatus, Prisma, type Coupon } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";

/**
 * Reglas de cupones, compartidas por la vista previa del checkout
 * (`previewCouponAction`) y por la creación del pedido (`placeOrderAction`).
 *
 * El descuento se aplica SOLO al subtotal de productos (no al envío) y nunca
 * puede superar ese subtotal.
 */

type Db = Prisma.TransactionClient | typeof prisma;

export class CouponError extends Error {}

/** Normaliza lo que escribe el cliente: "  bienvenido10 " -> "BIENVENIDO10". */
export const normalizeCouponCode = (code: string) => code.trim().toUpperCase();

/** Calcula el descuento (en COP) que otorga un cupón sobre un subtotal. */
export function computeDiscount(coupon: Coupon, subtotal: Prisma.Decimal): Prisma.Decimal {
  let discount =
    coupon.type === "PERCENT"
      ? subtotal.mul(coupon.value).div(100).toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN)
      : new Prisma.Decimal(coupon.value);

  if (coupon.maxDiscount && discount.gt(coupon.maxDiscount)) discount = new Prisma.Decimal(coupon.maxDiscount);
  if (discount.gt(subtotal)) discount = subtotal;
  return discount;
}

/**
 * Busca y valida un cupón para un cliente y un subtotal dados.
 * Lanza `CouponError` con un mensaje apto para mostrar al cliente.
 */
export async function findValidCoupon(
  db: Db,
  rawCode: string,
  userId: string,
  subtotal: Prisma.Decimal,
): Promise<Coupon> {
  const code = normalizeCouponCode(rawCode);
  const coupon = await db.coupon.findUnique({ where: { code } });
  const now = new Date();

  if (!coupon || !coupon.isActive) throw new CouponError("El cupón no existe o no está activo.");
  if (coupon.startsAt && coupon.startsAt > now) throw new CouponError("Este cupón todavía no está vigente.");
  if (coupon.expiresAt && coupon.expiresAt < now) throw new CouponError("Este cupón ya venció.");
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    throw new CouponError("Este cupón ya alcanzó su límite de usos.");
  }
  if (coupon.minSubtotal && subtotal.lt(coupon.minSubtotal)) {
    throw new CouponError(`Este cupón aplica para compras desde ${formatPrice(Number(coupon.minSubtotal))}.`);
  }
  if (coupon.onePerCustomer) {
    const used = await db.order.count({
      where: { userId, couponId: coupon.id, status: { notIn: [OrderStatus.CANCELLED] } },
    });
    if (used > 0) throw new CouponError("Ya usaste este cupón en un pedido anterior.");
  }
  return coupon;
}

/**
 * Reserva un uso del cupón dentro de la transacción del pedido.
 * `updateMany` con condición evita que dos compras simultáneas superen `maxUses`.
 */
export async function claimCouponUse(tx: Prisma.TransactionClient, coupon: Coupon) {
  const { count } = await tx.coupon.updateMany({
    where: {
      id: coupon.id,
      ...(coupon.maxUses !== null ? { usedCount: { lt: coupon.maxUses } } : {}),
    },
    data: { usedCount: { increment: 1 } },
  });
  if (count === 0) throw new CouponError("Este cupón ya alcanzó su límite de usos.");
}

/** Libera el uso del cupón cuando un pedido se cancela. */
export async function releaseCouponUse(tx: Prisma.TransactionClient, couponId: string | null) {
  if (!couponId) return;
  await tx.coupon.updateMany({
    where: { id: couponId, usedCount: { gt: 0 } },
    data: { usedCount: { decrement: 1 } },
  });
}

/** Texto corto del beneficio: "10 %" o "$ 50.000". */
export function describeCouponValue(coupon: Pick<Coupon, "type" | "value">) {
  return coupon.type === "PERCENT" ? `${Number(coupon.value)} %` : formatPrice(Number(coupon.value));
}
