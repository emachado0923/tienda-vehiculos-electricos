import "server-only";
import { after } from "next/server";
import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email/mailer";
import { orderConfirmationEmail } from "@/lib/email/templates";

/**
 * Aplica el resultado de un pago aprobado al pedido.
 * Idempotente: puede llamarse varias veces sin corromper datos.
 */
export async function applyApprovedPayment({
  orderId,
  method,
  transactionId,
}: {
  orderId: string;
  method: PaymentMethod;
  transactionId: string;
}): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, user: { select: { email: true } } },
  });
  if (!order) return;

  const { count } = await prisma.order.updateMany({
    where: { id: orderId, paymentStatus: { not: PaymentStatus.APPROVED } },
    data: {
      paymentStatus: PaymentStatus.APPROVED,
      status: order.status === OrderStatus.PENDING ? OrderStatus.PAID : order.status,
      paymentMethod: method,
      paymentRef: transactionId,
    },
  });

  if (count > 0) {
    const confirmed = { ...order, paymentStatus: PaymentStatus.APPROVED, paymentMethod: method };
    after(() => sendEmail(orderConfirmationEmail(order.user.email, confirmed)));
  }
}
