import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Integración con Mercado Pago — Checkout Pro (pago alojado en Mercado Pago).
 *
 * Flujo:
 *  1. Creamos el pedido (PENDING, stock reservado) y una "preferencia" de pago
 *     con external_reference = order.id. El cliente paga en Mercado Pago
 *     (tarjeta crédito/débito, PSE, saldo en cuenta…).
 *  2. Mercado Pago notifica por WEBHOOK → /api/webhooks/mercadopago.
 *  3. Al volver, /checkout/exito consulta el pago por si el webhook aún no llegó.
 *  4. El cron de pedidos abandonados vuelve a consultar antes de cancelar.
 *
 * Nunca confiamos en el query string ni en el cuerpo del webhook: el estado
 * siempre se lee de la API de Mercado Pago con nuestro Access Token.
 *
 * Variables de entorno:
 *  - MP_ACCESS_TOKEN     Credencial privada (APP_USR-… en producción). Sin ella se usa el pago simulado.
 *  - MP_WEBHOOK_SECRET   "Clave secreta" de Tus integraciones → Webhooks. Valida la firma x-signature.
 *
 * Docs: https://www.mercadopago.com.co/developers/es/docs/checkout-pro/overview
 */

const API = "https://api.mercadopago.com";

/** Hay pasarela real solo si está el Access Token; si no, se usa el mock. */
export function isMercadoPagoEnabled(): boolean {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

/** Estados de pago de Mercado Pago que nos interesan. */
export type MercadoPagoPaymentStatus =
  | "pending"
  | "approved"
  | "authorized"
  | "in_process"
  | "in_mediation"
  | "rejected"
  | "cancelled"
  | "refunded"
  | "charged_back";

export type MercadoPagoPayment = {
  id: number;
  status: MercadoPagoPaymentStatus;
  status_detail?: string;
  external_reference: string | null;
  transaction_amount: number;
  currency_id: string;
  /** credit_card, debit_card, bank_transfer (PSE), account_money, ticket… */
  payment_type_id?: string;
  date_approved?: string | null;
};

async function mpFetch<T>(path: string, init?: RequestInit & { idempotencyKey?: string }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      ...(init?.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`[mercadopago] ${init?.method ?? "GET"} ${path} → ${res.status} ${body.slice(0, 500)}`);
  }
  return res.json() as Promise<T>;
}

/** Mercado Pago rechaza back_urls / notification_url que no sean públicas. */
const isPublicHttps = (url: string) => url.startsWith("https://") && !/^https:\/\/(localhost|127\.0\.0\.1)/i.test(url);

export type CreatePreferenceInput = {
  orderId: string;
  orderNumber: number;
  /** Total final del pedido (productos − descuento + envío). */
  total: number;
  /** Resumen de productos para mostrar en Mercado Pago. */
  description: string;
  payer: { email: string; name?: string };
  /** URL pública de la tienda (APP_URL). */
  baseUrl: string;
  /** Tiempo para pagar; debe coincidir con la reserva de stock del pedido. */
  expiresInHours: number;
};

/**
 * Crea la preferencia de Checkout Pro y devuelve la URL de pago.
 *
 * Se cobra como UN solo ítem por el total del pedido: así el monto incluye
 * descuentos de cupón y envío exactamente como lo calculó el servidor
 * (Mercado Pago no admite ítems con precio negativo).
 */
export async function createPreference(input: CreatePreferenceInput): Promise<string> {
  const now = Date.now();
  const expires = new Date(now + input.expiresInHours * 60 * 60 * 1000).toISOString();
  const returnUrl = `${input.baseUrl}/checkout/exito?pedido=${input.orderNumber}`;
  const publicUrl = isPublicHttps(input.baseUrl);

  const preference = await mpFetch<{ id: string; init_point: string; sandbox_init_point?: string }>(
    "/checkout/preferences",
    {
      method: "POST",
      // Reintentar con la misma llave no crea preferencias duplicadas
      idempotencyKey: `pref-${input.orderId}-${Math.floor(now / 60000)}`,
      body: JSON.stringify({
        external_reference: input.orderId,
        statement_descriptor: "EMC POSITIVE",
        items: [
          {
            id: input.orderId,
            title: `Pedido #${input.orderNumber} — EMC Positive Energy`,
            description: input.description.slice(0, 250),
            quantity: 1,
            currency_id: "COP",
            unit_price: Math.round(input.total),
          },
        ],
        payer: { email: input.payer.email, ...(input.payer.name ? { name: input.payer.name } : {}) },
        back_urls: { success: returnUrl, pending: returnUrl, failure: returnUrl },
        // auto_return solo funciona con URLs https públicas
        ...(publicUrl ? { auto_return: "approved" } : {}),
        ...(publicUrl ? { notification_url: `${input.baseUrl}/api/webhooks/mercadopago?source_news=webhooks` } : {}),
        // Medios en efectivo (Efecty, etc.) pueden pagarse días después, cuando
        // el pedido ya se canceló y el stock se liberó: se excluyen.
        payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "atm" }], installments: 36 },
        expires: true,
        expiration_date_from: new Date(now).toISOString(),
        expiration_date_to: expires,
        date_of_expiration: expires,
        metadata: { order_id: input.orderId, order_number: input.orderNumber },
      }),
    },
  );

  // Con credenciales de prueba (TEST-…) se usa el checkout de sandbox
  return process.env.MP_ACCESS_TOKEN?.startsWith("TEST-") && preference.sandbox_init_point
    ? preference.sandbox_init_point
    : preference.init_point;
}

/** Consulta un pago por su ID (fuente de verdad). null si no existe. */
export async function fetchPayment(paymentId: string | number): Promise<MercadoPagoPayment | null> {
  if (!/^\d+$/.test(String(paymentId))) return null;
  try {
    return await mpFetch<MercadoPagoPayment>(`/v1/payments/${paymentId}`);
  } catch (error) {
    console.error(error);
    return null;
  }
}

/**
 * Pagos de un pedido (external_reference = order.id), del más reciente al
 * más antiguo. Prefiere uno aprobado si el cliente reintentó.
 */
export async function fetchLatestPaymentForOrder(orderId: string): Promise<MercadoPagoPayment | null> {
  try {
    const params = new URLSearchParams({ external_reference: orderId, sort: "date_created", criteria: "desc" });
    const { results } = await mpFetch<{ results: MercadoPagoPayment[] }>(`/v1/payments/search?${params}`);
    return results.find((p) => p.status === "approved") ?? results[0] ?? null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

/**
 * Valida la firma `x-signature` de un webhook de Mercado Pago.
 *
 * Header: "ts=1704908010,v1=618c8534…". v1 = HMAC-SHA256(secret, manifest) con
 * manifest = "id:{data.id};request-id:{x-request-id};ts:{ts};" (se omiten las
 * partes que no vienen). data.id se toma del query string, en minúsculas.
 */
export function verifyWebhookSignature(params: {
  signature: string | null;
  requestId: string | null;
  dataId: string | null;
}): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret || !params.signature) return false;

  const parts = Object.fromEntries(
    params.signature.split(",").map((part) => {
      const [k, ...v] = part.split("=");
      return [k.trim(), v.join("=").trim()];
    }),
  );
  const { ts, v1 } = parts;
  if (!ts || !v1) return false;

  let manifest = "";
  if (params.dataId) manifest += `id:${params.dataId.toLowerCase()};`;
  if (params.requestId) manifest += `request-id:${params.requestId};`;
  manifest += `ts:${ts};`;

  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1.toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}
