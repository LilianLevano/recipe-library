import { z } from "zod";

// The body of POST /api/favorites
// No coerce: in JSON a number stays a number, so "3" (text) is refused
export const favoriteBodySchema = z.object({
  recipeId: z.number().int().positive(),
});
