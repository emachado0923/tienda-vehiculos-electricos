"use server";

import { revalidatePath } from "next/cache";
import { ReviewStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/auth-guards";
import { hasPurchasedProduct, recomputeProductRating } from "@/lib/services/reviews";
import { reviewSchema } from "@/lib/validations/review";
import type { ActionState } from "@/types";

/**
 * Crea o edita la reseña del cliente para un producto.
 * Solo con compra verificada (pedido entregado). Toda reseña nueva o editada
 * vuelve a quedar PENDIENTE hasta que un admin la apruebe.
 */
export async function submitReviewAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: "Revisa los campos marcados.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { productId, rating, title, comment } = parsed.data;

  if (!(await hasPurchasedProduct(user.id, productId))) {
    return { ok: false, message: "Solo puedes reseñar productos que ya recibiste." };
  }

  const product = await prisma.$transaction(async (tx) => {
    await tx.review.upsert({
      where: { productId_userId: { productId, userId: user.id } },
      create: { productId, userId: user.id, rating, title, comment },
      update: { rating, title, comment, status: ReviewStatus.PENDING },
    });
    // Si editó una reseña ya aprobada, deja de contar hasta re-aprobarla
    await recomputeProductRating(productId, tx);
    return tx.product.findUniqueOrThrow({ where: { id: productId }, select: { slug: true } });
  });

  revalidatePath(`/productos/${product.slug}`);
  revalidatePath("/admin/resenas");
  return { ok: true, message: "¡Gracias! Tu reseña se publicará cuando la revisemos." };
}

const moderateSchema = z.object({
  id: z.string().min(1),
  status: z.enum(ReviewStatus),
});

/** Admin: aprueba, rechaza o devuelve a pendiente una reseña. */
export async function moderateReviewAction(formData: FormData) {
  await requireAdmin();
  const parsed = moderateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const review = await prisma.$transaction(async (tx) => {
    const updated = await tx.review.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status },
      include: { product: { select: { slug: true } } },
    });
    await recomputeProductRating(updated.productId, tx);
    return updated;
  });

  revalidatePath("/admin/resenas");
  revalidatePath(`/productos/${review.product.slug}`);
}

/** Admin: elimina una reseña (p. ej. spam). */
export async function deleteReviewAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const review = await prisma.review.findUnique({ where: { id }, include: { product: { select: { slug: true } } } });
  if (!review) return;

  await prisma.$transaction(async (tx) => {
    await tx.review.delete({ where: { id } });
    await recomputeProductRating(review.productId, tx);
  });

  revalidatePath("/admin/resenas");
  revalidatePath(`/productos/${review.product.slug}`);
}
