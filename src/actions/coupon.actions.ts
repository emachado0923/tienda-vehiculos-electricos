"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guards";
import { couponFormDataToObject, couponSchema } from "@/lib/validations/coupon";
import type { ActionState } from "@/types";

/** Crea o actualiza un cupón (si el FormData trae `id`, actualiza). */
export async function saveCouponAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = couponSchema.safeParse(couponFormDataToObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Revisa los campos marcados.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const id = formData.get("id")?.toString() || null;
  const data = parsed.data;

  try {
    if (id) await prisma.coupon.update({ where: { id }, data });
    else await prisma.coupon.create({ data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, fieldErrors: { code: ["Ya existe un cupón con ese código."] } };
    }
    console.error(error);
    return { ok: false, message: "No se pudo guardar el cupón." };
  }

  revalidatePath("/admin/cupones");
  redirect("/admin/cupones?saved=1");
}

/** Activa / desactiva un cupón sin borrarlo. */
export async function toggleCouponActiveAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const coupon = await prisma.coupon.findUnique({ where: { id }, select: { isActive: true } });
  if (!coupon) return;
  await prisma.coupon.update({ where: { id }, data: { isActive: !coupon.isActive } });
  revalidatePath("/admin/cupones");
}

/**
 * Elimina un cupón. Si ya se usó en pedidos, solo se desactiva: los pedidos
 * conservan el código y el descuento como copia histórica de todos modos.
 */
export async function deleteCouponAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const used = await prisma.order.count({ where: { couponId: id } });
  if (used > 0) {
    await prisma.coupon.update({ where: { id }, data: { isActive: false } });
    revalidatePath("/admin/cupones");
    redirect(`/admin/cupones?error=${encodeURIComponent("El cupón ya se usó en pedidos: se desactivó en lugar de eliminarlo.")}`);
  }
  await prisma.coupon.delete({ where: { id } });
  revalidatePath("/admin/cupones");
  redirect("/admin/cupones?deleted=1");
}
