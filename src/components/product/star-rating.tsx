import { cn } from "@/lib/utils";

type Props = {
  rating: number; // 0–5, admite decimales
  count?: number;
  size?: "sm" | "md";
  className?: string;
};

/** Estrellas de solo lectura. Rellena parcialmente según el promedio. */
export function StarRating({ rating, count, size = "sm", className }: Props) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  const label = `${rating.toFixed(1)} de 5 estrellas${count !== undefined ? `, ${count} reseña${count === 1 ? "" : "s"}` : ""}`;

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} role="img" aria-label={label} title={label}>
      <span className={cn("relative inline-block leading-none", size === "sm" ? "text-sm" : "text-xl")} aria-hidden>
        <span className="text-slate-300">★★★★★</span>
        <span className="absolute inset-0 overflow-hidden text-amber-400" style={{ width: `${pct}%` }}>★★★★★</span>
      </span>
      {count !== undefined && <span className="text-xs text-slate-500">({count})</span>}
    </span>
  );
}
