import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import { fetchPayment, isMercadoPagoEnabled } from "@/lib/payments/mercadopago";
import { applyMercadoPagoPayment, syncPendingPayment } from "@/lib/services/payments";
import { payOrderAction } from "@/actions/order.actions";

/** Mercado Pago vuelve con ?payment_id=…&status=…&external_reference=… (no confiables). */
type PageProps = { searchParams: Promise<{ pedido?: string; payment_id?: string }> };

export default async function CheckoutSuccessPage({ searchParams }: PageProps) {
  const user = await requireUser();
  const { pedido, payment_id: paymentId } = await searchParams;

  const find = () => prisma.order.findFirst({ where: { number: Number(pedido) || -1, userId: user.id } });
  let order = await find();

  if (!order) {
    return <p className="mx-auto max-w-xl px-4 py-24 text-center">Pedido no encontrado.</p>;
  }

  // Si el webhook aún no llegó, consultamos el estado directamente en Mercado Pago (idempotente)
  if (isMercadoPagoEnabled() && order.paymentStatus !== "APPROVED") {
    const payment = paymentId ? await fetchPayment(paymentId) : null;
    if (payment && payment.external_reference === order.id) await applyMercadoPagoPayment(payment);
    else await syncPendingPayment(order.id);
    order = (await find()) ?? order;
  }

  const approved = order.paymentStatus === "APPROVED";
  const declined = order.paymentStatus === "DECLINED";
  const canRetry = isMercadoPagoEnabled() && !approved && order.status === "PENDING";

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="text-6xl">{approved ? "✅" : declined ? "⚠️" : "⏳"}</span>
      <h1 className="text-3xl font-bold">
        {approved ? "¡Gracias por tu compra!" : declined ? "Tu pago no fue aprobado" : "Pedido recibido"}
      </h1>
      <p className="text-slate-600">
        Pedido <b>#{order.number}</b> · {formatPrice(Number(order.total))} · {PAYMENT_METHOD_LABELS[order.paymentMethod]}
      </p>
      {approved && <p className="text-sm text-slate-600">Te enviamos la confirmación por correo. Te avisaremos cuando despachemos tu pedido.</p>}
      {declined && (
        <p className="text-sm text-slate-600">
          Reservamos tus productos por unas horas. Puedes intentarlo de nuevo con otro medio de pago.
        </p>
      )}
      {!approved && !declined && (
        <p className="text-sm text-slate-600">
          {isMercadoPagoEnabled()
            ? "Estamos esperando la confirmación del pago (los pagos con PSE pueden tardar unos minutos). Te avisaremos por correo."
            : "Nuestro equipo se pondrá en contacto contigo para coordinar el pago y confirmar tu pedido."}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {canRetry && (
          <form action={payOrderAction}>
            <input type="hidden" name="orderId" value={order.id} />
            <button className="btn-primary">{declined ? "Reintentar pago" : "Ir a pagar"}</button>
          </form>
        )}
        <Link href={`/cuenta/pedidos/${order.id}`} className={canRetry ? "btn-secondary" : "btn-primary"}>Ver pedido</Link>
        <Link href="/productos" className="btn-secondary">Seguir comprando</Link>
      </div>
    </div>
  );
}
