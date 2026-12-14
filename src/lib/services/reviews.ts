import "server-only";
import { OrderStatus, Prisma, ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * Compra verificada: el cliente tiene al menos un pedido ENTREGADO que
 * incluye el producto. Solo ellos pueden reseñarlo.
 */
export async function hasPurchasedProduct(userId: string, productId: string, db: Db = prisma) {
  const count = await db.orderItem.count({
    where: { productId, order: { userId, status: OrderStatus.DELIVERED } },
  });
  return count > 0;
}

/**
 * Recalcula la calificación agregada del producto con sus reseñas APROBADAS.
 * Se guarda en Product para no agregar en cada vista del catálogo.
 */
export async function recomputeProductRating(productId: string, db: Db = prisma) {
  const agg = await db.review.aggregate({
    where: { productId, status: ReviewStatus.APPROVED },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await db.product.update({
    where: { id: productId },
    data: {
      ratingAvg: new Prisma.Decimal(agg._avg.rating ?? 0).toDecimalPlaces(2),
      reviewCount: agg._count._all,
    },
  });
}
