import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";
import { cardSelect, toCardDTO } from "@/lib/queries/products";
import { ProductCard } from "@/components/product/product-card";
import { WishlistButton } from "@/components/product/wishlist-button";

export const metadata: Metadata = { title: "Mis favoritos" };

/** Lista de deseos del cliente (solo productos activos). */
export default async function WishlistPage() {
  const user = await requireUser();
  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id, product: { isActive: true } },
    orderBy: { createdAt: "desc" },
    select: { product: { select: cardSelect } },
  });

  if (items.length === 0) {
    return (
      <div className="card p-10 text-center">
        <p className="font-semibold">Aún no tienes favoritos.</p>
        <p className="mt-1 text-sm text-slate-500">Toca «Guardar en favoritos» en cualquier producto para tenerlo a mano.</p>
        <Link href="/productos" className="btn-primary mt-4">Ir al catálogo</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ product }) => (
        <div key={product.id} className="space-y-2">
          <ProductCard product={toCardDTO(product)} />
          <WishlistButton productId={product.id} slug={product.slug} initialWishlisted isLoggedIn className="w-full justify-center" />
        </div>
      ))}
    </div>
  );
}
