import type { Request, Response } from "express";
import { getRecipeRating, rateRecipe } from "../../business/ratingService";
import { HttpError } from "../errors/HttpError";

// PUT /api/rating/:recipeID
export async function putRating(req: Request, res: Response) {
  if (!req.user) {
    throw new HttpError(401, "Authentification required");
  }

  const recipeId = Number(req.params.recipeId);
  const score = req.body.score;
  const rating = await rateRecipe(req.user.userId, recipeId, score);

  return res.status(200).json({ rating });
}

// GET /api/ratings/:recipeId
export async function getRatingByRecipeId(req: Request, res: Response) {
  const recipeId = Number(req.params.recipeId);
  const recipeRating = await getRecipeRating(recipeId);
  return res.status(200).json(recipeRating);
}
