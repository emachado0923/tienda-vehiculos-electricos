import { NextResponse, type NextRequest } from "next/server";
import { fetchPayment, verifyWebhookSignature } from "@/lib/payments/mercadopago";
import { applyMercadoPagoPayment } from "@/lib/services/payments";

/**
 * POST /api/webhooks/mercadopago
 *
 * Mercado Pago notifica aquí los cambios de un pago:
 *   ?data.id=123&type=payment   +   { "type": "payment", "data": { "id": "123" } }
 *
 * Es pública. Defensa en dos capas:
 *  1. Firma `x-signature` (HMAC con MP_WEBHOOK_SECRET).
 *  2. Nunca usamos el contenido de la notificación: consultamos el pago en la
 *     API de Mercado Pago con nuestro Access Token y validamos el monto.
 *
 * Responde 200 rápido; un 5xx hace que Mercado Pago reintente la entrega.
 */
export async function POST(request: NextRequest) {
  const url = request.nextUrl;
  const body = (await request.json().catch(() => ({}))) as { type?: string; topic?: string; data?: { id?: string | number } };

  const type = url.searchParams.get("type") ?? body.type ?? url.searchParams.get("topic") ?? body.topic;
  const dataId = url.searchParams.get("data.id") ?? (body.data?.id != null ? String(body.data.id) : null);

  if (process.env.MP_WEBHOOK_SECRET) {
    const valid = verifyWebhookSignature({
      signature: request.headers.get("x-signature"),
      requestId: request.headers.get("x-request-id"),
      dataId: url.searchParams.get("data.id"),
    });
    if (!valid) return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  } else {
    console.warn("[mercadopago] MP_WEBHOOK_SECRET no configurado: webhook sin verificación de firma");
  }

  // Solo nos interesan los pagos (otros temas: merchant_order, chargebacks…)
  if (type !== "payment" || !dataId) return NextResponse.json({ ok: true, ignored: true });

  try {
    const payment = await fetchPayment(dataId);
    if (payment) await applyMercadoPagoPayment(payment);
  } catch (error) {
    console.error("[mercadopago] error procesando el webhook", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
