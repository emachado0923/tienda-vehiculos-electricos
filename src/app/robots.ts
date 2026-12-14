import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Se genera en cada petición: en el build de Docker no existe APP_URL y quedaría "localhost"
export const dynamic = "force-dynamic";

/** /robots.txt — deja fuera de los buscadores las zonas privadas y transaccionales. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/cuenta", "/checkout", "/carrito", "/login", "/registro", "/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
