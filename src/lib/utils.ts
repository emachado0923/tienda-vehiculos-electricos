/** Une clases de Tailwind ignorando valores falsy. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const currencyFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

/** Formatea un valor monetario en pesos colombianos. */
export function formatPrice(value: number | string) {
  return currencyFormatter.format(Number(value));
}

/** Genera un slug URL-friendly: "Cargador Tipo 2 7kW" -> "cargador-tipo-2-7kw". */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "") // quita tildes
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium" }).format(date);
}

/**
 * Construye el enlace de chat directo de WhatsApp (https://wa.me/<número>).
 * Acepta el número tal como se escribe en el admin ("+57 302 216 7733",
 * "302-216-7733"...): se dejan solo dígitos y, si es un celular colombiano
 * de 10 dígitos sin indicativo, se antepone el 57.
 * `text` precarga un mensaje en el chat. Devuelve null si el número no es válido.
 */
export function whatsappUrl(phone: string | null | undefined, text?: string) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("3")) digits = `57${digits}`;
  if (digits.length < 8 || digits.length > 15) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
