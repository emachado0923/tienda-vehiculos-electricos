import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/queries/site-config";
import { WhatsAppLink } from "@/components/whatsapp/whatsapp";

export const metadata: Metadata = {
  title: "Política de Reembolsos y Devoluciones",
  description: "Conoce nuestra política de reembolsos, devoluciones y garantías.",
};

export default async function PoliticasReembolsoPage() {
  const config = await getSiteConfig();
  const storeName = config.storeName;
  const contactEmail = config.contactEmail ?? "contacto@emc-positive.com";
  const whatsapp = config.whatsapp;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-2 text-3xl font-bold">Política de Reembolsos y Devoluciones</h1>
      <p className="mb-8 text-sm text-slate-500">Última actualización: noviembre de 2026</p>

      <div className="prose prose-slate max-w-none space-y-8">

        <section>
          <h2 className="text-xl font-semibold">1. Derecho de retracto</h2>
          <p>
            De conformidad con la Ley 1480 de 2011 (Estatuto del Consumidor de Colombia),
            tienes derecho a retractarte de tu compra dentro de los <strong>5 días hábiles</strong> siguientes
            a la entrega del producto, siempre que el artículo se encuentre en perfectas condiciones,
            sin uso, con su empaque original y todos sus accesorios.
          </p>
          <p>
            Para ejercer este derecho, contáctanos antes de que venza el plazo mediante cualquiera
            de los canales indicados al final de este documento.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">2. Productos defectuosos o incorrectos</h2>
          <p>
            Si recibes un producto defectuoso, dañado durante el envío o diferente al que pediste,
            tienes hasta <strong>30 días calendario</strong> desde la recepción para reportarlo.
            En estos casos cubrimos el costo del envío de devolución y te ofrecemos:
          </p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Reemplazo del producto (sujeto a disponibilidad de inventario).</li>
            <li>Reembolso total del valor pagado.</li>
            <li>Nota crédito para usar en tu próxima compra.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">3. Proceso de devolución</h2>
          <ol className="list-decimal pl-6 space-y-2">
            <li>Contáctanos por correo o WhatsApp indicando tu número de pedido y el motivo de la devolución.</li>
            <li>Te enviaremos las instrucciones de empaque y la guía de devolución.</li>
            <li>Una vez recibido e inspeccionado el producto (3-5 días hábiles), procesamos el reembolso o el envío del reemplazo.</li>
            <li>El reembolso se realiza por el mismo medio de pago utilizado en la compra en un plazo de <strong>5 a 10 días hábiles</strong> según la entidad financiera.</li>
          </ol>
        </section>

        <section>
          <h2 className="text-xl font-semibold">4. Productos no sujetos a devolución</h2>
          <p>No aplica devolución en los siguientes casos:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Productos con signos de uso, desgaste o daño causado por el comprador.</li>
            <li>Productos sin empaque original o con sellos de seguridad rotos (salvo defecto de fábrica).</li>
            <li>Cables y adaptadores que hayan sido conectados a corriente (por razones de seguridad eléctrica).</li>
            <li>Pedidos personalizados o fabricados bajo especificación del cliente.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">5. Garantía</h2>
          <p>
            Todos nuestros productos cuentan con la garantía legal mínima establecida por el Estatuto
            del Consumidor (<strong>1 año</strong> para productos nuevos), salvo que el fabricante ofrezca
            una garantía mayor, en cuyo caso aplicará la del fabricante.
          </p>
          <p>
            La garantía cubre defectos de fabricación y fallas técnicas en condiciones normales de uso.
            No cubre daños por mal uso, instalación incorrecta, voltajes fuera de especificación o
            accidentes externos.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">6. Cancelación de pedidos</h2>
          <p>
            Puedes cancelar tu pedido sin costo siempre que no haya sido despachado. Una vez generada
            la guía de envío, aplicará el proceso de devolución descrito en la sección 3.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">7. Contacto</h2>
          <p>Para gestionar una devolución o reembolso comunícate con nosotros:</p>
          <ul className="list-none space-y-1">
            <li>✉ Correo: <a href={`mailto:${contactEmail}`} className="text-brand-600 hover:underline">{contactEmail}</a></li>
            {whatsapp && (
              <li>
                💬 WhatsApp:{" "}
                <WhatsAppLink
                  phone={whatsapp}
                  text="Hola, quiero solicitar una devolución. Mi número de pedido es: "
                  className="font-medium text-brand-600 hover:underline"
                >
                  {whatsapp}
                </WhatsAppLink>
              </li>
            )}
          </ul>
          <p className="mt-2 text-sm text-slate-500">
            Horario de atención: lunes a viernes de 8:00 a.m. a 5:00 p.m. (hora Colombia).
          </p>
        </section>

      </div>

      <p className="mt-10 text-xs text-slate-400">
        Esta política aplica para compras realizadas en {storeName} a través de{" "}
        <span className="font-medium">emc-positive.com</span>. Nos reservamos el derecho de
        actualizar este documento; la versión vigente siempre estará disponible en esta página.
      </p>
    </div>
  );
}
