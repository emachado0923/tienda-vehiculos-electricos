import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getProductBySlug } from "@/lib/queries/products";
import { hasPurchasedProduct } from "@/lib/services/reviews";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { LogoMark } from "@/components/brand/logo";
import { ReviewForm } from "@/components/product/review-form";
import { StarRating } from "@/components/product/star-rating";
import { WishlistButton } from "@/components/product/wishlist-button";
import { WhatsAppIcon, WhatsAppLink } from "@/components/whatsapp/whatsapp";
import { getSiteConfig } from "@/lib/queries/site-config";
import { CONNECTOR_LABELS, INVERTER_LABELS, PANEL_LABELS } from "@/lib/constants";
import { absoluteUrl, jsonLd, SITE_URL } from "@/lib/seo";
import { formatDate, formatPrice } from "@/lib/utils";

type PageProps = { params: Promise<{ slug: string }> };

/** Descripción para buscadores: la corta, o el inicio de la larga (máx. 160 caracteres). */
const metaDescription = (p: { shortDescription: string | null; description: string }) =>
  (p.shortDescription ?? p.description.replace(/\s+/g, " ")).slice(0, 160);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Producto no encontrado", robots: { index: false } };

  const description = metaDescription(product);
  const images = product.images.slice(0, 4).map((img) => ({ url: absoluteUrl(img.url), alt: img.alt ?? product.title }));
  return {
    title: product.title,
    description,
    alternates: { canonical: `/productos/${product.slug}` },
    openGraph: { type: "website", title: product.title, description, url: `/productos/${product.slug}`, images },
    twitter: { card: images.length ? "summary_large_image" : "summary", title: product.title, description },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const session = await auth();
  // Número de WhatsApp de la tienda (consulta ya cacheada por el layout)
  const config = await getSiteConfig();
  const userId = session?.user?.id;
  const [reviews, myReview, canReview, wishlisted] = await Promise.all([
    prisma.review.findMany({
      where: { productId: product.id, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: { select: { name: true } } },
    }),
    userId ? prisma.review.findUnique({ where: { productId_userId: { productId: product.id, userId } } }) : null,
    userId ? hasPurchasedProduct(userId, product.id) : false,
    userId
      ? prisma.wishlistItem.findUnique({ where: { userId_productId: { userId, productId: product.id } } }).then(Boolean)
      : false,
  ]);
  const ratingAvg = Number(product.ratingAvg);

  const price = Number(product.price);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const specs = (product.specs ?? {}) as Record<string, string>;

  // Atributos técnicos indexados + especificaciones libres
  const technical: [string, string][] = [
    ["SKU", product.sku],
    ...(product.brand ? [["Marca", product.brand] as [string, string]] : []),
    ...(product.connectorType ? [["Conector", CONNECTOR_LABELS[product.connectorType]] as [string, string]] : []),
    ...(product.powerKw ? [["Potencia", `${Number(product.powerKw)} kW`] as [string, string]] : []),
    ...(product.panelType ? [["Tipo de panel", PANEL_LABELS[product.panelType]] as [string, string]] : []),
    ...(product.inverterType ? [["Tipo de inversor", INVERTER_LABELS[product.inverterType]] as [string, string]] : []),
    ...Object.entries(specs),
  ];

  // Datos estructurados (schema.org) para resultados enriquecidos de Google:
  // precio, disponibilidad, calificación y ruta de navegación.
  const productUrl = `${SITE_URL}/productos/${product.slug}`;
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      description: metaDescription(product),
      sku: product.sku,
      url: productUrl,
      image: product.images.map((img) => absoluteUrl(img.url)),
      category: product.category.name,
      ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
      offers: {
        "@type": "Offer",
        url: productUrl,
        priceCurrency: "COP",
        price: price.toFixed(0),
        availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
      },
      ...(product.reviewCount > 0
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: ratingAvg.toFixed(1),
              reviewCount: product.reviewCount,
            },
            review: reviews.slice(0, 5).map((r) => ({
              "@type": "Review",
              reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
              author: { "@type": "Person", name: r.user.name ?? "Cliente" },
              datePublished: r.createdAt.toISOString().slice(0, 10),
              reviewBody: r.comment,
            })),
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Catálogo", item: `${SITE_URL}/productos` },
        { "@type": "ListItem", position: 2, name: product.category.name, item: `${SITE_URL}/productos?category=${product.category.slug}` },
        { "@type": "ListItem", position: 3, name: product.title, item: productUrl },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData)} />
      <nav className="mb-6 text-sm text-slate-500">
        <Link href="/productos" className="hover:text-brand-700">Catálogo</Link>
        {" / "}
        <Link href={`/productos?category=${product.category.slug}`} className="hover:text-brand-700">
          {product.category.name}
        </Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Galería */}
        <div className="space-y-3">
          <div className="card relative aspect-square overflow-hidden">
            {product.images[0] ? (
              <Image src={product.images[0].url} alt={product.images[0].alt ?? product.title} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center">
                <LogoMark className="h-16 w-16 text-slate-300" />
              </div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {product.images.slice(1).map((img) => (
                <div key={img.id} className="card relative aspect-square overflow-hidden">
                  <Image src={img.url} alt={img.alt ?? ""} fill sizes="20vw" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Información */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{product.title}</h1>
          {product.reviewCount > 0 && (
            <a href="#resenas" className="mt-2 inline-block hover:opacity-80">
              <StarRating rating={ratingAvg} count={product.reviewCount} />
            </a>
          )}
          {product.shortDescription && <p className="mt-3 text-slate-600">{product.shortDescription}</p>}

          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold">{formatPrice(price)}</span>
            {compareAt && compareAt > price && (
              <span className="text-lg text-slate-400 line-through">{formatPrice(compareAt)}</span>
            )}
          </div>
          <p className={`mt-2 text-sm font-medium ${product.stock > 0 ? "text-brand-700" : "text-rose-600"}`}>
            {product.stock > 0 ? `${product.stock} unidades disponibles` : "Sin stock"}
          </p>

          <AddToCartButton
            withQuantity
            className="mt-6 max-w-md"
            product={{
              productId: product.id,
              slug: product.slug,
              title: product.title,
              sku: product.sku,
              price,
              imageUrl: product.images[0]?.url ?? null,
              stock: product.stock,
            }}
          />
          <WishlistButton
            productId={product.id}
            slug={product.slug}
            initialWishlisted={wishlisted}
            isLoggedIn={!!userId}
            className="mt-3"
          />
          {/* Consulta directa por WhatsApp con el producto ya mencionado */}
          <WhatsAppLink
            phone={config.whatsapp}
            text={`Hola, quiero información sobre "${product.title}" (SKU ${product.sku}): ${productUrl}`}
            className="mt-3 flex max-w-md items-center justify-center gap-2 rounded-lg border border-[#25D366] px-4 py-2.5 text-sm font-semibold text-[#128C7E] transition hover:bg-[#25D366]/10"
          >
            <WhatsAppIcon className="h-5 w-5" />
            Preguntar por WhatsApp
          </WhatsAppLink>

          <section className="mt-10">
            <h2 className="mb-3 text-lg font-semibold">Especificaciones técnicas</h2>
            <dl className="card divide-y divide-slate-100">
              {technical.map(([k, v]) => (
                <div key={k} className="grid grid-cols-2 gap-4 px-4 py-2.5 text-sm">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-10">
            <h2 className="mb-3 text-lg font-semibold">Descripción</h2>
            <div className="whitespace-pre-line text-slate-700">{product.description}</div>
          </section>
        </div>
      </div>

      {/* Reseñas */}
      <section id="resenas" className="mt-16 scroll-mt-24">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <h2 className="text-2xl font-bold">Opiniones de clientes</h2>
          {product.reviewCount > 0 && (
            <span className="flex items-center gap-2">
              <StarRating rating={ratingAvg} size="md" />
              <span className="font-semibold">{ratingAvg.toFixed(1)}</span>
              <span className="text-sm text-slate-500">· {product.reviewCount} reseña{product.reviewCount === 1 ? "" : "s"}</span>
            </span>
          )}
        </div>

        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            {reviews.length === 0 && <p className="text-slate-500">Todavía no hay reseñas de este producto.</p>}
            {reviews.map((r) => (
              <article key={r.id} className="card p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <StarRating rating={r.rating} />
                  {r.title && <h3 className="font-semibold">{r.title}</h3>}
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.comment}</p>
                <p className="mt-3 text-xs text-slate-500">
                  {r.user.name ?? "Cliente"} · {formatDate(r.createdAt)} · <span className="text-brand-700">✓ Compra verificada</span>
                </p>
              </article>
            ))}
          </div>

          <aside>
            {!userId ? (
              <p className="card p-5 text-sm text-slate-600">
                <Link href={`/login?callbackUrl=${encodeURIComponent(`/productos/${product.slug}`)}`} className="font-semibold text-brand-700 hover:underline">
                  Inicia sesión
                </Link>{" "}
                para opinar sobre un producto que hayas recibido.
              </p>
            ) : canReview ? (
              <div className="space-y-3">
                <h3 className="font-semibold">{myReview ? "Tu reseña" : "Escribe una reseña"}</h3>
                {myReview && (
                  <p className={`rounded-lg p-3 text-xs ${myReview.status === "APPROVED" ? "bg-brand-50 text-brand-700" : myReview.status === "REJECTED" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-800"}`}>
                    {myReview.status === "APPROVED" && "Publicada. Si la editas, se revisará de nuevo."}
                    {myReview.status === "PENDING" && "En revisión: la publicaremos pronto."}
                    {myReview.status === "REJECTED" && "No fue publicada por no cumplir nuestras normas. Puedes editarla y enviarla de nuevo."}
                  </p>
                )}
                <ReviewForm
                  productId={product.id}
                  initial={myReview ? { rating: myReview.rating, title: myReview.title ?? "", comment: myReview.comment } : undefined}
                />
              </div>
            ) : (
              <p className="card p-5 text-sm text-slate-600">
                Podrás dejar tu reseña cuando recibas este producto. Solo publicamos opiniones de compras verificadas.
              </p>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
