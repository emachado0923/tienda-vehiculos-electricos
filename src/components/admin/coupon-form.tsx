"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import type { CouponType } from "@prisma/client";
import { saveCouponAction } from "@/actions/coupon.actions";
import { FieldError, FormField } from "@/components/ui/form-field";
import type { ActionState } from "@/types";

/** Valores serializables (fechas como "AAAA-MM-DD" para <input type="date">). */
export type CouponFormValues = {
  id?: string;
  code: string;
  description: string;
  type: CouponType;
  value: number;
  minSubtotal: number | null;
  maxDiscount: number | null;
  maxUses: number | null;
  onePerCustomer: boolean;
  isActive: boolean;
  startsAt: string;
  expiresAt: string;
};

/** Formulario de creación/edición de cupones del dashboard. */
export function CouponForm({ initial }: { initial?: CouponFormValues }) {
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(saveCouponAction, { ok: false });
  const [type, setType] = useState<CouponType>(initial?.type ?? "PERCENT");
  const e = state.fieldErrors ?? {};

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault(); // evita el reset automático de React 19 si hay errores
        const fd = new FormData(ev.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="card max-w-2xl space-y-5 p-6"
    >
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Código"
          name="code"
          defaultValue={initial?.code}
          required
          errors={e.code}
          hint="Ej. BIENVENIDO10. Se guarda en mayúsculas"
          className="[&_input]:font-mono [&_input]:uppercase"
        />
        <FormField label="Descripción (opcional)" name="description" defaultValue={initial?.description} errors={e.description} hint="Se muestra al cliente al aplicarlo" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="type" className="label">Tipo de descuento</label>
          <select id="type" name="type" value={type} onChange={(ev) => setType(ev.target.value as CouponType)} className="input">
            <option value="PERCENT">Porcentaje (%)</option>
            <option value="FIXED">Monto fijo (COP)</option>
          </select>
          <FieldError errors={e.type} />
        </div>
        <FormField
          label={type === "PERCENT" ? "Porcentaje" : "Monto (COP)"}
          name="value"
          type="number"
          min="0"
          max={type === "PERCENT" ? "100" : undefined}
          step={type === "PERCENT" ? "1" : "100"}
          defaultValue={initial?.value}
          required
          errors={e.value}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Compra mínima (COP, opcional)" name="minSubtotal" type="number" min="0" step="100" defaultValue={initial?.minSubtotal ?? ""} errors={e.minSubtotal} />
        {type === "PERCENT" && (
          <FormField label="Descuento máximo (COP, opcional)" name="maxDiscount" type="number" min="0" step="100" defaultValue={initial?.maxDiscount ?? ""} errors={e.maxDiscount} hint="Tope para porcentajes altos" />
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Válido desde (opcional)" name="startsAt" type="date" defaultValue={initial?.startsAt} errors={e.startsAt} />
        <FormField label="Vence (opcional)" name="expiresAt" type="date" defaultValue={initial?.expiresAt} errors={e.expiresAt} hint="Incluye todo ese día" />
        <FormField label="Usos totales (opcional)" name="maxUses" type="number" min="1" step="1" defaultValue={initial?.maxUses ?? ""} errors={e.maxUses} hint="Vacío = ilimitado" />
      </div>

      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="onePerCustomer" defaultChecked={initial?.onePerCustomer ?? false} className="accent-brand-600" />
          Un uso por cliente
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="isActive" defaultChecked={initial?.isActive ?? true} className="accent-brand-600" />
          Activo
        </label>
      </div>

      {state.message && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{state.message}</p>}

      <div className="flex gap-3">
        <button className="btn-primary" disabled={isPending}>
          {isPending ? "Guardando…" : initial?.id ? "Guardar cambios" : "Crear cupón"}
        </button>
        <Link href="/admin/cupones" className="btn-secondary">Cancelar</Link>
      </div>
    </form>
  );
}
