/**
 * Integración con Mercado Pago (Checkout Pro)
 *
 * Para activar:
 *  1. Crea tu cuenta en https://www.mercadopago.com.co
 *  2. Obtén tus credenciales en: https://www.mercadopago.com.co/developers/panel/app
 *  3. Agrega al .env del droplet:
 *       MP_ACCESS_TOKEN=APP_USR-xxxx   (producción) o TEST-xxxx (sandbox)
 *       MP_PUBLIC_KEY=APP_USR-xxxx     (para el frontend si se necesita)
 *  4. Instala el SDK: npm install mercadopago
 *  5. Descomenta el código de este archivo y conéctalo en order.actions.ts
 *
 * Documentación: https://www.mercadopago.com.co/developers/es/docs/checkout-pro/landing
 */

export function isMercadoPagoEnabled(): boolean {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

/*
// ===========================================================
// Descomenta este bloque cuando tengas el MP_ACCESS_TOKEN
// ===========================================================
import { MercadoPagoConfig, Preference } from "mercadopago";

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN!,
});

export async function buildMercadoPagoPreference({
  reference,
  items,
  amount,
  email,
  redirectBaseUrl,
}: {
  reference: string;
  items: { title: string; quantity: number; unit_price: number }[];
  amount: number;
  email: string;
  redirectBaseUrl: string;
}): Promise<string> {
  const preference = new Preference(client);

  const response = await preference.create({
    body: {
      external_reference: reference,
      items,
      payer: { email },
      back_urls: {
        success: `${redirectBaseUrl}/checkout/exito`,
        failure: `${redirectBaseUrl}/checkout/exito`,
        pending: `${redirectBaseUrl}/checkout/exito`,
      },
      auto_return: "approved",
      notification_url: `${redirectBaseUrl}/api/webhooks/mercadopago`,
    },
  });

  return response.init_point!; // URL de pago de Mercado Pago
}
*/
