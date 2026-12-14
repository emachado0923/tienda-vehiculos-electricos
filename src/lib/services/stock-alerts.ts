import "server-only";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email/mailer";
import { lowStockEmail } from "@/lib/email/templates";
import { getSiteConfig } from "@/lib/queries/site-config";

/**
 * Alerta al admin cuando una venta deja productos en stock bajo.
 *
 * Solo avisa cuando el producto CRUZA el umbral con esta venta
 * (stock previo > umbral >= stock actual), para no enviar un correo en cada
 * venta posterior de un producto que ya estaba bajo.
 *
 * Destinatario: SiteConfig.alertEmail → SiteConfig.contactEmail → todos los admins.
 */
export async function notifyLowStock(sold: { productId: string; quantity: number }[]) {
  if (sold.length === 0) return;
  try {
    const products = await prisma.product.findMany({
      where: { id: { in: sold.map((s) => s.productId) } },
      select: { id: true, title: true, sku: true, stock: true, lowStockThreshold: true },
    });

    const crossed = products.filter((p) => {
      const qty = sold.find((s) => s.productId === p.id)?.quantity ?? 0;
      return p.stock <= p.lowStockThreshold && p.stock + qty > p.lowStockThreshold;
    });
    if (crossed.length === 0) return;

    const recipients = await alertRecipients();
    for (const to of recipients) await sendEmail(lowStockEmail(to, crossed));
  } catch (error) {
    // Una alerta fallida nunca debe afectar el pedido
    console.error("Error enviando alerta de stock bajo:", error);
  }
}

async function alertRecipients(): Promise<string[]> {
  const config = await getSiteConfig();
  const configured = config.alertEmail || config.contactEmail;
  if (configured) return [configured];
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { email: true } });
  return admins.map((a) => a.email);
}
