"use client";

import { useState, useTransition } from "react";
import { sendQuoteAction } from "@/actions/quote.actions";

type ServiceType = "cargador" | "solar";

type Props = { service: ServiceType };

export function QuoteForm({ service }: Props) {
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await sendQuoteAction({
        service,
        name: fd.get("name") as string,
        email: fd.get("email") as string,
        phone: fd.get("phone") as string,
        city: fd.get("city") as string,
        message: fd.get("message") as string,
        chargerType: fd.get("chargerType") as string | undefined,
        vehicleBrand: fd.get("vehicleBrand") as string | undefined,
        monthlyBill: fd.get("monthlyBill") as string | undefined,
        propertyType: fd.get("propertyType") as string | undefined,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSent(true);
    });
  }

  if (sent) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-8 text-center">
        <span className="text-5xl">✅</span>
        <h3 className="mt-4 text-xl font-bold text-green-800">¡Solicitud enviada!</h3>
        <p className="mt-2 text-green-700">
          Nuestro equipo revisará tu información y te contactará en máximo <strong>24 horas hábiles</strong>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="label">Nombre completo *</label>
          <input id="name" name="name" required className="input" placeholder="Juan Pérez" autoComplete="name" />
        </div>
        <div>
          <label htmlFor="email" className="label">Correo electrónico *</label>
          <input id="email" name="email" type="email" required className="input" placeholder="juan@correo.com" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Teléfono / WhatsApp *</label>
          <input id="phone" name="phone" type="tel" required className="input" placeholder="300 000 0000" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="city" className="label">Ciudad *</label>
          <input id="city" name="city" required className="input" placeholder="Medellín" />
        </div>
      </div>

      {/* Campos específicos por servicio */}
      {service === "cargador" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="chargerType" className="label">Tipo de cargador</label>
            <select id="chargerType" name="chargerType" className="input">
              <option value="">No sé / por definir</option>
              <option>Wallbox monofásico 7.4 kW</option>
              <option>Wallbox trifásico 11 kW</option>
              <option>Wallbox trifásico 22 kW</option>
              <option>Cargador portátil (EVSE)</option>
              <option>Cargador DC rápido</option>
            </select>
          </div>
          <div>
            <label htmlFor="vehicleBrand" className="label">Marca / modelo del vehículo</label>
            <input id="vehicleBrand" name="vehicleBrand" className="input" placeholder="Ej: BYD Atto 3, Renault Zoe…" />
          </div>
        </div>
      )}

      {service === "solar" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="monthlyBill" className="label">Factura mensual de energía</label>
            <select id="monthlyBill" name="monthlyBill" className="input">
              <option value="">Selecciona un rango</option>
              <option>Menos de $100.000</option>
              <option>$100.000 – $300.000</option>
              <option>$300.000 – $600.000</option>
              <option>$600.000 – $1.000.000</option>
              <option>Más de $1.000.000</option>
            </select>
          </div>
          <div>
            <label htmlFor="propertyType" className="label">Tipo de inmueble</label>
            <select id="propertyType" name="propertyType" className="input">
              <option value="">Selecciona</option>
              <option>Casa residencial</option>
              <option>Apartamento</option>
              <option>Local comercial</option>
              <option>Bodega / industria</option>
              <option>Finca / rural</option>
            </select>
          </div>
        </div>
      )}

      <div>
        <label htmlFor="message" className="label">Cuéntanos qué necesitas *</label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          className="input resize-none"
          placeholder={
            service === "cargador"
              ? "Ej: Tengo un garaje en un apartamento piso 3, quiero instalar un cargador de 11 kW para mi BYD…"
              : "Ej: Tengo una casa de 2 pisos, consumo alto de AC, quiero reducir mi factura y tener autonomía…"
          }
        />
      </div>

      {error && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>
      )}

      <button type="submit" disabled={isPending} className="btn-primary w-full py-3 text-base">
        {isPending ? "Enviando…" : "Solicitar cotización gratuita"}
      </button>

      <p className="text-center text-xs text-slate-500">
        Sin compromiso · Te respondemos en máximo 24 horas hábiles
      </p>
    </form>
  );
}
