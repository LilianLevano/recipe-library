import type { Request, Response } from "express";
import {
  addFavorite,
  getMyFavorites,
  removeFavorite,
} from "../../business/favoriteService";
import { HttpError } from "../errors/HttpError";

// GET /api/favorites
export async function getFavorites(req: Request, res: Response) {
  if (!req.user) {
    throw new HttpError(401, "Authentification required");
  }

  const favorites = await getMyFavorites(req.user.userId);

  return res.status(200).json({ favorites });
}

// POST /api/favorites
export async function postFavorite(req: Request, res: Response) {
  if (!req.user) {
    throw new HttpError(401, "Authentification required");
  }

  const recipeId = req.body.recipeId;
  const favorite = await addFavorite(req.user.userId, recipeId);
  return res.status(201).json({ favorite });
}

// DEETE /api/favorites/:recipeId
export async function deleteFavoriteByRecipeId(req: Request, res: Response) {
  if (!req.user) {
    throw new HttpError(401, "Authentification required");
  }

  const recipeId = Number(req.params.recipeId);
  await removeFavorite(req.user.userId, recipeId);

  return res.status(204).send();
}
