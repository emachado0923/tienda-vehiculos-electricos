/**
 * Utilidades de SEO: URL pública canónica y serialización segura de JSON-LD.
 */

/** URL pública de la tienda, sin "/" final (APP_URL en producción: https://emc-positive.com). */
export const SITE_URL = (process.env.APP_URL ?? process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Convierte una ruta o URL relativa en absoluta (las imágenes locales empiezan por "/"). */
export const absoluteUrl = (pathOrUrl: string) => (pathOrUrl.startsWith("http") ? pathOrUrl : `${SITE_URL}${pathOrUrl}`);

/**
 * Serializa datos estructurados para <script type="application/ld+json">.
 * Escapa "<" para que un texto con "</script>" no pueda cerrar la etiqueta (XSS).
 */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
