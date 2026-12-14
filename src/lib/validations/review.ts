import { z } from "zod";

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Elige de 1 a 5 estrellas").max(5),
  title: z.preprocess((v) => (v === "" ? null : v), z.string().trim().max(120).nullable()),
  comment: z.string().trim().min(10, "Cuéntanos un poco más (mínimo 10 caracteres)").max(2000),
});
