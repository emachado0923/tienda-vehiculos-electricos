import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { QuoteForm } from "@/components/services/quote-form";

export const metadata: Metadata = {
  title: "Instalación de Cargadores Wallbox para Vehículos Eléctricos",
  description:
    "Servicio profesional de instalación de cargadores tipo wallbox para vehículos eléctricos en Colombia. Cotización gratuita, asesoría y garantía de instalación.",
};

const STEPS = [
  {
    n: "01",
    title: "Visita técnica",
    desc: "Evaluamos tu instalación eléctrica, el tipo de vehículo y las condiciones del espacio para definir la solución óptima.",
  },
  {
    n: "02",
    title: "Propuesta personalizada",
    desc: "Te enviamos una cotización detallada con el cargador recomendado, materiales y mano de obra. Sin letra pequeña.",
  },
  {
    n: "03",
    title: "Instalación certificada",
    desc: "Técnicos certificados instalan tu cargador según la normativa RETIE vigente, con cableado y protecciones adecuadas.",
  },
  {
    n: "04",
    title: "Puesta en marcha",
    desc: "Probamos el sistema completo, te explicamos el uso y te entregamos certificado de instalación y garantía.",
  },
];

const FAQS = [
  {
    q: "¿Qué tipo de instalación eléctrica necesito?",
    a: "Para un wallbox de 7.4 kW (monofásico) necesitas un circuito dedicado de 32 A. Para 11 o 22 kW (trifásico) se requiere red trifásica. Lo evaluamos en la visita técnica sin costo.",
  },
  {
    q: "¿Cuánto tiempo demora la instalación?",
    a: "Una instalación estándar toma entre 4 y 8 horas. Casos con adecuaciones eléctricas mayores pueden requerir 1 a 2 días.",
  },
  {
    q: "¿Funciona con cualquier vehículo eléctrico?",
    a: "Sí. Instalamos cargadores con conector Tipo 2, Tipo 1, CCS2 y CHAdeMO, compatibles con todas las marcas: BYD, Renault, Volkswagen, Hyundai, Kia, Tesla (con adaptador), y más.",
  },
  {
    q: "¿Qué garantía tiene la instalación?",
    a: "Ofrecemos 1 año de garantía en mano de obra y aplicamos la garantía de fábrica del cargador (1 a 3 años según fabricante).",
  },
  {
    q: "¿Puedo instalar un cargador en un apartamento o conjunto residencial?",
    a: "Sí, con la aprobación del administrador. Te ayudamos con la documentación técnica necesaria para presentar ante la administración.",
  },
];

export default function InstalacionCargadoresPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden py-32 text-white">
        {/* Imagen de fondo a pantalla completa */}
        <div className="absolute inset-0">
          <Image
            src="/images/ev-charging-wallbox.jpg"
            alt="Auto eléctrico siendo cargado con wallbox"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-night-900/85 via-night-900/60 to-transparent" />
        </div>
        {/* Contenido centrado a la izquierda */}
        <div className="relative mx-auto max-w-5xl px-4">
          <div className="max-w-xl">
            <span className="mb-4 inline-block rounded-full bg-white/20 px-4 py-1 text-sm font-semibold backdrop-blur-sm">
              Servicio profesional
            </span>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
              Instalación de<br /> Cargadores Wallbox
            </h1>
            <p className="mt-4 text-lg text-white/90">
              Instalamos tu cargador eléctrico en casa, oficina o parqueadero.
              Visita técnica gratuita, certificación RETIE y garantía incluida.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#cotizar" className="rounded-lg bg-brand-500 px-6 py-3 font-semibold text-white shadow hover:bg-brand-600 transition">
                Solicitar cotización gratis
              </a>
              <Link href="/productos?kind=EV_ACCESSORY" className="rounded-lg border border-white/40 px-6 py-3 font-semibold text-white hover:bg-white/10 transition">
                Ver cargadores
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section className="py-16 bg-slate-50">
        <div className="mx-auto max-w-5xl px-4">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: "⚡", title: "Carga hasta 8× más rápido", desc: "Que un enchufe doméstico convencional" },
              { icon: "🛡️", title: "Instalación certificada", desc: "Cumplimiento RETIE y normas NTC" },
              { icon: "📱", title: "Monitoreo inteligente", desc: "Control desde app y programación de carga" },
              { icon: "🔧", title: "Garantía de 1 año", desc: "En mano de obra + garantía del fabricante" },
            ].map((b) => (
              <div key={b.title} className="card p-6 text-center">
                <span className="text-4xl">{b.icon}</span>
                <h3 className="mt-3 font-semibold">{b.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Proceso */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-10 text-center text-3xl font-bold">¿Cómo funciona?</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="relative">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
                  {s.n}
                </div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tipos de cargadores */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-10 text-center text-3xl font-bold">Tipos de instalación</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Residencial monofásico",
                power: "7.4 kW",
                time: "~8-10h para 60 kWh",
                ideal: "Casa o apartamento con red monofásica",
                connector: "Tipo 2 / Tipo 1",
              },
              {
                title: "Residencial / empresarial trifásico",
                power: "11 – 22 kW",
                time: "~3-6h para 60 kWh",
                ideal: "Inmuebles con red trifásica disponible",
                connector: "Tipo 2",
                featured: true,
              },
              {
                title: "Carga rápida DC",
                power: "50 – 150 kW",
                time: "~20-45 min para 60 kWh",
                ideal: "Flotas empresariales y puntos de recarga públicos",
                connector: "CCS2 / CHAdeMO",
              },
            ].map((t) => (
              <div key={t.title} className={`card p-6 ${t.featured ? "border-brand-500 border-2 ring-2 ring-brand-200" : ""}`}>
                {t.featured && (
                  <span className="mb-3 inline-block rounded-full bg-brand-100 px-3 py-0.5 text-xs font-semibold text-brand-700">
                    Más popular
                  </span>
                )}
                <h3 className="font-bold">{t.title}</h3>
                <p className="mt-2 text-3xl font-bold text-brand-600">{t.power}</p>
                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  <li>⏱ {t.time}</li>
                  <li>🏠 {t.ideal}</li>
                  <li>🔌 Conector: {t.connector}</li>
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="mb-10 text-center text-3xl font-bold">Preguntas frecuentes</h2>
          <div className="space-y-4">
            {FAQS.map((faq) => (
              <details key={faq.q} className="card group p-5">
                <summary className="cursor-pointer list-none font-semibold group-open:text-brand-600">
                  {faq.q}
                </summary>
                <p className="mt-3 text-sm text-slate-600">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Formulario de cotización */}
      <section id="cotizar" className="bg-slate-50 py-16">
        <div className="mx-auto max-w-2xl px-4">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold">Solicita tu cotización gratis</h2>
            <p className="mt-2 text-slate-500">
              Completa el formulario y te contactamos en máximo 24 horas hábiles.
            </p>
          </div>
          <div className="card p-8">
            <QuoteForm service="cargador" />
          </div>
        </div>
      </section>
    </>
  );
}
