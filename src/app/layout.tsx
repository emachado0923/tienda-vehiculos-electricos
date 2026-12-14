import type { Metadata } from "next";
import { CartProvider } from "@/components/cart/cart-provider";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  // Base para resolver URLs relativas de canonical y Open Graph
  metadataBase: new URL(SITE_URL),
  title: {
    default: "EMC Positive Energy — Accesorios para vehículos eléctricos y energía solar",
    template: "%s | EMC Positive Energy",
  },
  description:
    "Cargadores, adaptadores Tipo 1/Tipo 2/CCS2, cables de carga, paneles solares, inversores híbridos y baterías LiFePO4.",
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "EMC Positive Energy",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: extensiones (ej. LanguageTool) agregan atributos a <html>
    <html lang="es" suppressHydrationWarning>
      <body className="bg-slate-50 font-sans text-slate-900 antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
