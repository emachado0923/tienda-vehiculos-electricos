"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";

/** Agrega o quita un producto de los favoritos del cliente. Devuelve el estado final. */
export async function toggleWishlistAction(productId: string): Promise<{ wishlisted: boolean }> {
  const user = await requireUser();
  const id = z.string().min(1).parse(productId);
  const key = { userId_productId: { userId: user.id, productId: id } };

  const existing = await prisma.wishlistItem.findUnique({ where: key });
  if (existing) {
    await prisma.wishlistItem.delete({ where: key });
  } else {
    // Solo productos activos; si no existe, Prisma lanza por la FK
    const product = await prisma.product.findFirst({ where: { id, isActive: true }, select: { id: true } });
    if (!product) return { wishlisted: false };
    await prisma.wishlistItem.create({ data: { userId: user.id, productId: id } });
  }

  revalidatePath("/cuenta/favoritos");
  return { wishlisted: !existing };
}
