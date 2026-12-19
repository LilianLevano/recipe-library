import { type Rating } from "../generated/prisma/client";
import { HttpError } from "../api/errors/HttpError";
import { getRatingStats, upsertRating } from "../data/ratingRepository";
import { recipeExists } from "../data/recipeClient";

// The only rating fields that may leave the server (no id, no userId)
export type RatingDto = {
  recipeId: number;
  score: number;
};

// What GET /api/ratings/:recipeId sends back
export type RecipeRatingDro = {
  recipeId: number;
  average: number | null;
  count: number;
};

export function toRatingDto(rating: Rating): RatingDto {
  return {
    recipeId: rating.recipeId,
    score: rating.score,
  };
}

// PUT /api/ratings/:recipeId
export async function rateRecipe(
  userId: number,
  recipeId: number,
  score: number,
): Promise<RatingDto> {
  if (!(await recipeExists(recipeId))) {
    throw new HttpError(404, "Recipe not found");
  }
  const rating = await upsertRating(userId, recipeId, score);
  return toRatingDto(rating);
}

// GET /api/ratings/:recipeId
export async function getRecipeRating(
  recipeId: number,
): Promise<RecipeRatingDro> {
  const stats = await getRatingStats(recipeId);

  let average;
  if (stats.average === null) {
    average = null;
  } else {
    average = Math.round(stats.average * 10) / 10;
  }

  return { recipeId, average, count: stats.count };
}
