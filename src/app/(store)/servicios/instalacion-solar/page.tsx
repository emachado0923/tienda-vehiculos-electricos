import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { QuoteForm } from "@/components/services/quote-form";

export const metadata: Metadata = {
  title: "Instalación de Sistemas de Energía Solar en Colombia",
  description:
    "Diseñamos e instalamos sistemas fotovoltaicos para hogares y empresas en Colombia. Reduce tu factura de energía hasta un 90%. Cotización gratuita.",
};

const STEPS = [
  {
    n: "01",
    title: "Análisis energético",
    desc: "Revisamos tus facturas de energía y el potencial solar de tu inmueble para diseñar el sistema exacto que necesitas.",
  },
  {
    n: "02",
    title: "Diseño del sistema",
    desc: "Calculamos la cantidad de paneles, el inversor y las baterías (si aplica) para maximizar tu retorno de inversión.",
  },
  {
    n: "03",
    title: "Instalación y conexión",
    desc: "Técnicos certificados instalan los paneles, el inversor y gestionan la conexión a la red o instalación off-grid.",
  },
  {
    n: "04",
    title: "Monitoreo y postventa",
    desc: "Accede al rendimiento de tu sistema desde el celular y cuenta con soporte técnico durante toda la garantía.",
  },
];

const FAQS = [
  {
    q: "¿Cuánto puedo reducir mi factura de energía?",
    a: "Dependiendo del tamaño del sistema y tu consumo, puedes reducir tu factura entre un 60% y un 90%. En sistemas con baterías puedes alcanzar independencia total de la red.",
  },
  {
    q: "¿En cuánto tiempo recupero la inversión?",
    a: "Para sistemas residenciales el retorno de inversión (ROI) es típicamente entre 4 y 7 años. Los sistemas para empresas suelen recuperarse en 3-5 años gracias al mayor consumo.",
  },
  {
    q: "¿Qué pasa cuando no hay sol (noche o días nublados)?",
    a: "Con conexión a la red, consumes energía de la red cuando no hay producción solar. Con baterías, usas la energía almacenada. Los días nublados los paneles siguen generando, aunque con menor eficiencia.",
  },
  {
    q: "¿Es compatible con la conexión a la red eléctrica de Colombia?",
    a: "Sí. La Ley 1715 de 2014 y la resolución CREG 174 de 2021 regulan los sistemas de generación distribuida. Te ayudamos con todo el trámite ante el operador de red.",
  },
  {
    q: "¿Qué garantía tienen los paneles solares?",
    a: "Los paneles de marcas premium incluyen garantía de producto de 10 años y garantía de rendimiento lineal de 25-30 años. Los inversores tienen garantía de 5 a 10 años.",
  },
  {
    q: "¿Puedo cargar mi vehículo eléctrico con energía solar?",
    a: "¡Absolutamente! Es la combinación perfecta. Dimensionamos el sistema para incluir la carga de tu EV y maximizar el autoconsumo.",
  },
];

export default function InstalacionSolarPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-night-900 to-night-800 py-20 text-white">
        {/* Imagen de fondo */}
        <div className="absolute inset-0">
          <Image
            src="/products/panel-solar-monocristalino-550w.jpg"
            alt="Paneles solares instalados"
            fill
            className="object-cover opacity-20 mix-blend-luminosity"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-br from-night-900/80 to-night-800/90" />
        </div>
        {/* Contenido */}
        <div className="relative mx-auto max-w-5xl px-4 lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
          <div>
            <span className="mb-4 inline-block rounded-full bg-white/20 px-4 py-1 text-sm font-semibold">
              Energía renovable
            </span>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
              Instalación de<br /> Sistemas Solares
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/90">
              Deja de pagar facturas de energía excesivas. Instalamos tu sistema fotovoltaico
              con paneles de alta eficiencia, inversores híbridos y baterías LiFePO4.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#cotizar" className="rounded-lg bg-brand-500 px-6 py-3 font-semibold text-white shadow hover:bg-brand-600 transition">
                Solicitar cotización gratis
              </a>
              <Link href="/productos?kind=RENEWABLE_ENERGY" className="rounded-lg border border-white/40 px-6 py-3 font-semibold text-white hover:bg-white/10 transition">
                Ver productos solares
              </Link>
            </div>
          </div>
          {/* Imagen destacada a la derecha */}
          <div className="mt-10 hidden lg:block">
            <div className="relative mx-auto h-80 w-80 overflow-hidden rounded-2xl shadow-2xl ring-4 ring-white/20">
              <Image
                src="/products/panel-solar-bifacial-600w.jpg"
                alt="Panel solar bifacial 600W"
                fill
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Métricas */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: "☀️", value: "Hasta 90%", label: "Reducción en factura" },
              { icon: "💰", value: "4-7 años", label: "Retorno de inversión" },
              { icon: "🌿", value: "25-30 años", label: "Vida útil de los paneles" },
              { icon: "📉", value: "Ley 1715", label: "Incentivos tributarios" },
            ].map((m) => (
              <div key={m.label} className="card p-6 text-center">
                <span className="text-4xl">{m.icon}</span>
                <p className="mt-3 text-2xl font-bold text-brand-600">{m.value}</p>
                <p className="mt-1 text-sm text-slate-500">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Proceso */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-10 text-center text-3xl font-bold">¿Cómo es el proceso?</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n}>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-night-900 text-lg font-bold text-white">
                  {s.n}
                </div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tipos de sistemas */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-10 text-center text-3xl font-bold">Tipos de sistemas</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                title: "On-Grid (conectado a la red)",
                icon: "🏘️",
                desc: "Genera tu propia energía y vende los excedentes a la red. Sin baterías. Ideal si tienes suministro estable de energía.",
                pros: ["Menor costo inicial", "Créditos de energía excedente", "Menor mantenimiento"],
              },
              {
                title: "Híbrido con baterías",
                icon: "🔋",
                desc: "Lo mejor de los dos mundos: generas, almacenas en baterías LiFePO4 y te conectas a la red como respaldo.",
                pros: ["Autonomía en cortes de luz", "Máximo autoconsumo", "Carga tu EV con sol"],
                featured: true,
              },
              {
                title: "Off-Grid (autónomo)",
                icon: "🌄",
                desc: "Sistema totalmente independiente de la red eléctrica. Ideal para fincas, zonas rurales o inmuebles sin conexión.",
                pros: ["Independencia total", "Zonas sin red eléctrica", "Sin factura de energía"],
              },
            ].map((t) => (
              <div key={t.title} className={`card p-6 ${t.featured ? "border-brand-500 border-2 ring-2 ring-brand-200" : ""}`}>
                {t.featured && (
                  <span className="mb-3 inline-block rounded-full bg-brand-100 px-3 py-0.5 text-xs font-semibold text-brand-700">
                    Más popular
                  </span>
                )}
                <span className="text-3xl">{t.icon}</span>
                <h3 className="mt-3 font-bold">{t.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{t.desc}</p>
                <ul className="mt-4 space-y-1">
                  {t.pros.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-sm text-slate-700">
                      <span className="text-green-500">✓</span> {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Incentivos Ley 1715 */}
      <section className="bg-green-50 py-16">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <span className="text-4xl">📋</span>
          <h2 className="mt-4 text-2xl font-bold">Beneficios tributarios — Ley 1715 de 2014</h2>
          <p className="mt-3 text-slate-600">
            En Colombia, las empresas que instalen sistemas de energía renovable pueden acceder a:
          </p>
          <div className="mt-6 grid gap-4 text-left sm:grid-cols-2">
            {[
              { title: "Deducción renta", desc: "50% del valor invertido deducible del impuesto de renta" },
              { title: "Depreciación acelerada", desc: "Depreciación en 5 años en lugar de los 20 convencionales" },
              { title: "IVA excluido", desc: "Equipos e insumos excluidos de IVA" },
              { title: "Arancel 0%", desc: "Exención de aranceles para importación de equipos" },
            ].map((b) => (
              <div key={b.title} className="rounded-lg bg-white p-4 shadow-sm">
                <p className="font-semibold text-green-700">{b.title}</p>
                <p className="mt-1 text-sm text-slate-600">{b.desc}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            * Aplica para personas jurídicas. Te asesoramos en el trámite de certificación ante la UPME.
          </p>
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

      {/* Formulario */}
      <section id="cotizar" className="bg-slate-50 py-16">
        <div className="mx-auto max-w-2xl px-4">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold">Solicita tu cotización gratis</h2>
            <p className="mt-2 text-slate-500">
              Cuéntanos tu situación y te diseñamos el sistema ideal para tu hogar o empresa.
            </p>
          </div>
          <div className="card p-8">
            <QuoteForm service="solar" />
          </div>
        </div>
      </section>
    </>
  );
}
