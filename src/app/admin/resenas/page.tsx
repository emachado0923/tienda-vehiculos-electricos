import type { Metadata } from "next";
import Link from "next/link";
import { ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { deleteReviewAction, moderateReviewAction } from "@/actions/review.actions";
import { StarRating } from "@/components/product/star-rating";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reseñas" };

const TABS: { status: ReviewStatus; label: string }[] = [
  { status: "PENDING", label: "Pendientes" },
  { status: "APPROVED", label: "Aprobadas" },
  { status: "REJECTED", label: "Rechazadas" },
];

type PageProps = { searchParams: Promise<{ estado?: string }> };

/** Moderación de reseñas: solo las aprobadas se publican y cuentan en la calificación. */
export default async function AdminReviewsPage({ searchParams }: PageProps) {
  const { estado } = await searchParams;
  const status = TABS.find((t) => t.status === estado)?.status ?? "PENDING";

  const [reviews, counts] = await Promise.all([
    prisma.review.findMany({
      where: { status },
      orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" }, // las pendientes más antiguas primero
      take: 100,
      include: {
        user: { select: { name: true, email: true } },
        product: { select: { title: true, slug: true } },
      },
    }),
    prisma.review.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const countOf = (s: ReviewStatus) => counts.find((c) => c.status === s)?._count._all ?? 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reseñas</h1>

      <nav className="flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.status}
            href={`/admin/resenas?estado=${t.status}`}
            className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", t.status === status ? "bg-night-900 text-white" : "bg-white text-slate-600 hover:bg-slate-100")}
          >
            {t.label} ({countOf(t.status)})
          </Link>
        ))}
      </nav>

      <div className="space-y-4">
        {reviews.map((r) => (
          <article key={r.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <Link href={`/productos/${r.product.slug}`} target="_blank" className="text-sm font-medium text-brand-700 hover:underline">
                  {r.product.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <StarRating rating={r.rating} />
                  {r.title && <h2 className="font-semibold">{r.title}</h2>}
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.comment}</p>
                <p className="mt-2 text-xs text-slate-500">
                  {r.user.name ?? "Sin nombre"} · {r.user.email} · {formatDate(r.createdAt)}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                {status !== "APPROVED" && (
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="APPROVED" />
                    <button className="btn-primary">Aprobar</button>
                  </form>
                )}
                {status !== "REJECTED" && (
                  <form action={moderateReviewAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="REJECTED" />
                    <button className="btn-secondary">Rechazar</button>
                  </form>
                )}
                <form action={deleteReviewAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <button className="px-2 text-sm text-rose-600 hover:underline">Eliminar</button>
                </form>
              </div>
            </div>
          </article>
        ))}
        {reviews.length === 0 && <p className="card p-8 text-center text-slate-500">No hay reseñas en este estado.</p>}
      </div>
    </div>
  );
}
