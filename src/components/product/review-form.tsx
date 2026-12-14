"use client";

import { startTransition, useActionState, useState } from "react";
import { submitReviewAction } from "@/actions/review.actions";
import { FieldError } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/types";

type Props = {
  productId: string;
  /** Reseña existente del cliente (para editarla). */
  initial?: { rating: number; title: string; comment: string };
};

/** Formulario de reseña (estrellas + título + comentario). */
export function ReviewForm({ productId, initial }: Props) {
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(submitReviewAction, { ok: false });
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const e = state.fieldErrors ?? {};

  if (state.ok) {
    return <p className="rounded-lg bg-brand-50 p-4 text-sm text-brand-700" role="status">{state.message}</p>;
  }

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="card space-y-4 p-5"
    >
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating || ""} />

      <div>
        <span className="label">Tu calificación</span>
        <div className="flex gap-1" role="radiogroup" aria-label="Calificación" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} estrella${n > 1 ? "s" : ""}`}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className={cn("text-3xl leading-none transition", n <= (hover || rating) ? "text-amber-400" : "text-slate-300")}
            >
              ★
            </button>
          ))}
        </div>
        <FieldError errors={e.rating} />
      </div>

      <div>
        <label htmlFor="review-title" className="label">Título (opcional)</label>
        <input id="review-title" name="title" maxLength={120} defaultValue={initial?.title} className="input" placeholder="Ej. Carga rápido y sin calentarse" />
        <FieldError errors={e.title} />
      </div>

      <div>
        <label htmlFor="review-comment" className="label">Tu experiencia</label>
        <textarea
          id="review-comment"
          name="comment"
          rows={4}
          maxLength={2000}
          required
          defaultValue={initial?.comment}
          className="input"
          placeholder="¿Con qué vehículo o instalación lo usas? ¿Cómo ha funcionado?"
        />
        <FieldError errors={e.comment} />
      </div>

      {state.message && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{state.message}</p>}

      <button className="btn-primary" disabled={isPending}>
        {isPending ? "Enviando…" : initial ? "Actualizar reseña" : "Publicar reseña"}
      </button>
    </form>
  );
}
