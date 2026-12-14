import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";
import { isMercadoPagoEnabled } from "@/lib/payments/mercadopago";
import { syncPendingPayment } from "@/lib/services/payments";
import { payOrderAction } from "@/actions/order.actions";
import { OrderDetail } from "@/components/order/order-detail";

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ pago?: string }> };

export default async function CustomerOrderPage({ params, searchParams }: PageProps) {
  const user = await requireUser();
  const { id } = await params;
  const { pago } = await searchParams;

  // Filtrar por userId impide ver pedidos de otros clientes (IDOR)
  const find = () => prisma.order.findFirst({ where: { id, userId: user.id }, include: { items: true } });
  let order = await find();
  if (!order) notFound();

  // Pago aún no aprobado: verifica con Mercado Pago por si el webhook no llegó
  if (order.status === "PENDING" && order.paymentStatus !== "APPROVED" && isMercadoPagoEnabled()) {
    await syncPendingPayment(order.id);
    order = (await find()) ?? order;
  }

  const canPay = isMercadoPagoEnabled() && order.status === "PENDING" && order.paymentStatus !== "APPROVED";

  return (
    <div className="space-y-6">
      {pago === "error" && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">
          No pudimos conectar con Mercado Pago. Intenta de nuevo en unos minutos.
        </p>
      )}
      {canPay && (
        <div className="card flex flex-wrap items-center justify-between gap-4 border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-900">
            {order.paymentStatus === "DECLINED"
              ? "El pago de este pedido no fue aprobado. Tus productos siguen reservados por unas horas."
              : "Este pedido está pendiente de pago."}
          </p>
          <form action={payOrderAction}>
            <input type="hidden" name="orderId" value={order.id} />
            <button className="btn-primary">Pagar con Mercado Pago</button>
          </form>
        </div>
      )}
      <OrderDetail order={order} />
    </div>
  );
}
