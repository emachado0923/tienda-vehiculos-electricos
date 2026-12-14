import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { deleteCouponAction, toggleCouponActiveAction } from "@/actions/coupon.actions";
import { describeCouponValue } from "@/lib/services/coupons";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Cupones" };

type PageProps = { searchParams: Promise<{ saved?: string; deleted?: string; error?: string }> };

/** Estado efectivo de un cupón (activo puede estar vencido o agotado). */
function couponState(c: { isActive: boolean; startsAt: Date | null; expiresAt: Date | null; maxUses: number | null; usedCount: number }) {
  const now = new Date();
  if (!c.isActive) return { label: "Inactivo", className: "bg-slate-200 text-slate-600" };
  if (c.expiresAt && c.expiresAt < now) return { label: "Vencido", className: "bg-rose-100 text-rose-700" };
  if (c.maxUses !== null && c.usedCount >= c.maxUses) return { label: "Agotado", className: "bg-rose-100 text-rose-700" };
  if (c.startsAt && c.startsAt > now) return { label: "Programado", className: "bg-amber-100 text-amber-800" };
  return { label: "Activo", className: "bg-brand-100 text-brand-700" };
}

export default async function AdminCouponsPage({ searchParams }: PageProps) {
  const { saved, deleted, error } = await searchParams;
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Cupones de descuento</h1>
        <Link href="/admin/cupones/nuevo" className="btn-primary">+ Nuevo cupón</Link>
      </div>

      {saved && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-700">Cupón guardado.</p>}
      {deleted && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-700">Cupón eliminado.</p>}
      {error && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800" role="alert">{error}</p>}

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Descuento</th>
              <th className="px-4 py-3">Condiciones</th>
              <th className="px-4 py-3">Usos</th>
              <th className="px-4 py-3">Vigencia</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {coupons.map((c) => {
              const state = couponState(c);
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold">{c.code}</p>
                    {c.description && <p className="text-xs text-slate-500">{c.description}</p>}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {describeCouponValue(c)}
                    {c.maxDiscount && <span className="block text-xs text-slate-500">máx. {formatPrice(Number(c.maxDiscount))}</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {c.minSubtotal ? <p>Desde {formatPrice(Number(c.minSubtotal))}</p> : null}
                    {c.onePerCustomer && <p>1 por cliente</p>}
                    {!c.minSubtotal && !c.onePerCustomer && "—"}
                  </td>
                  <td className="px-4 py-3">{c.usedCount}{c.maxUses !== null && ` / ${c.maxUses}`}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {c.startsAt && <p>Desde {formatDate(c.startsAt)}</p>}
                    {c.expiresAt ? <p>Hasta {formatDate(c.expiresAt)}</p> : <p>Sin vencimiento</p>}
                  </td>
                  <td className="px-4 py-3">
                    <form action={toggleCouponActiveAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${state.className}`} title="Clic para activar/desactivar">
                        {state.label}
                      </button>
                    </form>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3">
                      <Link href={`/admin/cupones/${c.id}/editar`} className="text-brand-700 hover:underline">Editar</Link>
                      <form action={deleteCouponAction}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="text-rose-600 hover:underline">Eliminar</button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
            {coupons.length === 0 && (
              <tr><td colSpan={7} className="p-8 text-center text-slate-500">Aún no hay cupones. Crea el primero, por ejemplo <b className="font-mono">BIENVENIDO10</b>.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
