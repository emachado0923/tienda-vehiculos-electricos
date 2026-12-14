import { z } from "zod";
import { CouponType } from "@prisma/client";

const emptyToNull = (v: unknown) => (v === "" || v === undefined || v === null ? null : v);

/** Fecha de un <input type="date"> ("2026-12-31") o vacío. */
const optionalDate = z.preprocess(emptyToNull, z.coerce.date("Fecha inválida").nullable());
const optionalMoney = z.preprocess(emptyToNull, z.coerce.number().positive("Debe ser mayor a 0").nullable());

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "Mínimo 3 caracteres")
      .max(40)
      .regex(/^[A-Za-z0-9_-]+$/, "Solo letras, números, guiones y guion bajo")
      .transform((v) => v.toUpperCase()),
    description: z.preprocess(emptyToNull, z.string().trim().max(200).nullable()),
    type: z.enum(CouponType, "Selecciona el tipo"),
    value: z.coerce.number().positive("Debe ser mayor a 0"),
    minSubtotal: optionalMoney,
    maxDiscount: optionalMoney,
    maxUses: z.preprocess(emptyToNull, z.coerce.number().int().positive("Debe ser mayor a 0").nullable()),
    onePerCustomer: z.boolean(),
    isActive: z.boolean(),
    startsAt: optionalDate,
    expiresAt: optionalDate,
  })
  .refine((c) => c.type !== "PERCENT" || c.value <= 100, {
    path: ["value"],
    message: "Un porcentaje no puede superar 100",
  })
  .refine((c) => !c.startsAt || !c.expiresAt || c.startsAt <= c.expiresAt, {
    path: ["expiresAt"],
    message: "Debe ser posterior a la fecha de inicio",
  });

export type CouponInput = z.infer<typeof couponSchema>;

/** FormData del formulario del dashboard -> objeto para `couponSchema`. */
export function couponFormDataToObject(formData: FormData) {
  // Vence al FINAL del día elegido (hora de Colombia, UTC-5)
  const expires = formData.get("expiresAt")?.toString();
  const starts = formData.get("startsAt")?.toString();
  return {
    ...Object.fromEntries(formData),
    startsAt: starts ? `${starts}T00:00:00-05:00` : "",
    expiresAt: expires ? `${expires}T23:59:59-05:00` : "",
    onePerCustomer: formData.get("onePerCustomer") === "on",
    isActive: formData.get("isActive") === "on",
  };
}
