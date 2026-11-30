"use server";

import { after } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email/mailer";
import { getSiteConfig } from "@/lib/queries/site-config";

const quoteSchema = z.object({
  service: z.enum(["cargador", "solar"]),
  name: z.string().min(2, "Ingresa tu nombre completo"),
  email: z.string().email("Correo inválido"),
  phone: z.string().min(7, "Ingresa tu teléfono"),
  city: z.string().min(2, "Ingresa tu ciudad"),
  message: z.string().min(10, "Describe brevemente lo que necesitas").max(1000),
  // Campos específicos cargador
  chargerType: z.string().optional(),
  vehicleBrand: z.string().optional(),
  // Campos específicos solar
  monthlyBill: z.string().optional(),
  propertyType: z.string().optional(),
});

export type QuoteInput = z.infer<typeof quoteSchema>;

type QuoteResult = { ok: true } | { ok: false; message: string };

const SERVICE_LABELS: Record<"cargador" | "solar", string> = {
  cargador: "Instalación de cargador wallbox",
  solar: "Instalación de sistema solar",
};

export async function sendQuoteAction(input: QuoteInput): Promise<QuoteResult> {
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const data = parsed.data;
  const config = await getSiteConfig();
  const to = config.contactEmail ?? process.env.SMTP_USER ?? "contacto@emc-positive.com";
  const serviceLabel = SERVICE_LABELS[data.service];

  const specificFields =
    data.service === "cargador"
      ? `
        <tr><td style="padding:4px 8px;color:#64748b">Tipo de cargador</td><td style="padding:4px 8px">${data.chargerType || "No especificado"}</td></tr>
        <tr><td style="padding:4px 8px;color:#64748b">Vehículo</td><td style="padding:4px 8px">${data.vehicleBrand || "No especificado"}</td></tr>
      `
      : `
        <tr><td style="padding:4px 8px;color:#64748b">Factura mensual</td><td style="padding:4px 8px">${data.monthlyBill || "No especificado"}</td></tr>
        <tr><td style="padding:4px 8px;color:#64748b">Tipo de inmueble</td><td style="padding:4px 8px">${data.propertyType || "No especificado"}</td></tr>
      `;

  const html = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
      <div style="background:#f4572b;padding:24px;border-radius:12px 12px 0 0">
        <h1 style="color:white;margin:0;font-size:20px">Nueva solicitud de cotización</h1>
        <p style="color:#ffe4dc;margin:4px 0 0">${serviceLabel}</p>
      </div>
      <div style="background:#fff;border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 12px 12px">
        <table style="width:100%;border-collapse:collapse">
          <tr><td style="padding:4px 8px;color:#64748b">Nombre</td><td style="padding:4px 8px;font-weight:600">${data.name}</td></tr>
          <tr><td style="padding:4px 8px;color:#64748b">Correo</td><td style="padding:4px 8px"><a href="mailto:${data.email}">${data.email}</a></td></tr>
          <tr><td style="padding:4px 8px;color:#64748b">Teléfono</td><td style="padding:4px 8px">${data.phone}</td></tr>
          <tr><td style="padding:4px 8px;color:#64748b">Ciudad</td><td style="padding:4px 8px">${data.city}</td></tr>
          ${specificFields}
        </table>
        <div style="margin-top:16px;padding:16px;background:#f8fafc;border-radius:8px">
          <p style="margin:0 0 4px;color:#64748b;font-size:13px">Mensaje</p>
          <p style="margin:0">${data.message.replace(/\n/g, "<br>")}</p>
        </div>
      </div>
    </div>
  `;

  after(() =>
    sendEmail({
      to,
      subject: `[Cotización] ${serviceLabel} — ${data.name}`,
      html,
      text: `Nueva cotización de ${data.name} (${data.email} / ${data.phone}) en ${data.city}.\n\n${data.message}`,
    })
  );

  return { ok: true };
}
