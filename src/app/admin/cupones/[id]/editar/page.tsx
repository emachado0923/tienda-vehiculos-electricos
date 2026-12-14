import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CouponForm } from "@/components/admin/coupon-form";

export const metadata: Metadata = { title: "Editar cupón" };

type PageProps = { params: Promise<{ id: string }> };

/** Fecha -> "AAAA-MM-DD" en hora de Colombia, para <input type="date">. */
const toDateInput = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(d) : "";

export default async function EditCouponPage({ params }: PageProps) {
  const { id } = await params;
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Editar cupón <span className="font-mono">{coupon.code}</span></h1>
      <p className="text-sm text-slate-500">Usado en {coupon.usedCount} pedido(s) no cancelado(s).</p>
      <CouponForm
        initial={{
          id: coupon.id,
          code: coupon.code,
          description: coupon.description ?? "",
          type: coupon.type,
          value: Number(coupon.value),
          minSubtotal: coupon.minSubtotal ? Number(coupon.minSubtotal) : null,
          maxDiscount: coupon.maxDiscount ? Number(coupon.maxDiscount) : null,
          maxUses: coupon.maxUses,
          onePerCustomer: coupon.onePerCustomer,
          isActive: coupon.isActive,
          startsAt: toDateInput(coupon.startsAt),
          expiresAt: toDateInput(coupon.expiresAt),
        }}
      />
    </div>
  );
}
