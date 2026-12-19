import { z } from "zod";

// The body of PUT /api/ratings/:recipeId
// No coerce: the score must be a JSON number
export const ratingBodySchema = z.object({
  score: z
    .number("Score must be a number")
    .int("Score must be a whole number")
    .min(1, "Score must be between 1 and 5")
    .max(5, "Score must be between 1 and 5"),
});
