"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { toggleWishlistAction } from "@/actions/wishlist.actions";
import { cn } from "@/lib/utils";

type Props = {
  productId: string;
  slug: string;
  initialWishlisted: boolean;
  /** false = visitante: el botón lleva al login y regresa al producto. */
  isLoggedIn: boolean;
  className?: string;
};

/** Corazón de favoritos con actualización optimista. */
export function WishlistButton({ productId, slug, initialWishlisted, isLoggedIn, className }: Props) {
  const [wishlisted, setWishlisted] = useOptimistic(initialWishlisted);
  const [isPending, startTransition] = useTransition();

  const classes = cn(
    "inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition",
    wishlisted ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    className,
  );
  const heart = <span aria-hidden className="text-lg leading-none">{wishlisted ? "♥" : "♡"}</span>;

  if (!isLoggedIn) {
    return (
      <Link href={`/login?callbackUrl=${encodeURIComponent(`/productos/${slug}`)}`} className={classes}>
        {heart} Guardar en favoritos
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={wishlisted}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          setWishlisted(!wishlisted);
          await toggleWishlistAction(productId);
        })
      }
      className={classes}
    >
      {heart} {wishlisted ? "En favoritos" : "Guardar en favoritos"}
    </button>
  );
}
