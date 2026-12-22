import { z } from "zod";

// The body of POST /api/pdf/jobs: only ids, the gateway looks up the recipes itself
export const pdfJobBodySchema = z.object({
  type: z.enum(["recipe", "shoppingList"]),
  recipeIds: z
    .array(z.number().int().positive())
    .min(1, "At least one recipe is required")
    .max(10, "At most 10 recipes per PDF"),
});

// The :id in /api/pdf/jobs/:id: a UUID, so "abc" is a 400 before we call the pdf-service
export const pdfJobIdParamsSchema = z.object({
  id: z.uuid(),
});
