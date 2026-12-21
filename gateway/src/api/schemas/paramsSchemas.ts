import { z } from "zod";

// The :recipeId in /api/favorites/:recipeId and /api/ratings/:recipeId
// (always text in a URL, so we convert it to a number)
export const recipeIdParamsSchema = z.object({
  recipeId: z.coerce.number().int().positive(),
});

// The :id in /api/admin/api-keys/:id
export const apiKeyIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});
