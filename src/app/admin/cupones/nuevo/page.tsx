import type { Metadata } from "next";
import { CouponForm } from "@/components/admin/coupon-form";

export const metadata: Metadata = { title: "Nuevo cupón" };

export default function NewCouponPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Nuevo cupón</h1>
      <CouponForm />
    </div>
  );
}
