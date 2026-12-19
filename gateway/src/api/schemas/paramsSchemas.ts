import { z } from "zod";

// The :recipeId in /api/favorites/:recipeId and /api/ratings/:recipeId
// (always text in a URL, so we convert it to a number)
export const recipeIdParamsSchema = z.object({
  recipeId: z.coerce.number().int().positive(),
});
