import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl, SITE_URL } from "@/lib/seo";

// Se genera en cada petición: en el build de Docker no hay base de datos
export const dynamic = "force-dynamic";

/** /sitemap.xml — páginas públicas, categorías y productos activos (con sus imágenes). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      select: { slug: true, updatedAt: true, images: { select: { url: true }, orderBy: { position: "asc" }, take: 3 } },
    }),
    prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/productos`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/productos?kind=EV_ACCESSORY`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/productos?kind=RENEWABLE_ENERGY`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/servicios/instalacion-cargadores`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/servicios/instalacion-solar`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/politicas-reembolso`, changeFrequency: "yearly", priority: 0.3 },
  ];

  return [
    ...staticPages,
    ...categories.map((c) => ({
      url: `${SITE_URL}/productos?category=${encodeURIComponent(c.slug)}`,
      lastModified: c.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      url: `${SITE_URL}/productos/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: p.images.map((img) => absoluteUrl(img.url)),
    })),
  ];
}
