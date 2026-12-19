import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { validate } from "../middlewares/validate";
import { favoriteBodySchema } from "../schemas/favoriteSchemas";
import { recipeIdParamsSchema } from "../schemas/paramsSchemas";
import {
  deleteFavoriteByRecipeId,
  getFavorites,
  postFavorite,
} from "../controllers/favoriteController";

export const favoriteRouter = Router();

favoriteRouter.get("/", requireAuth, getFavorites);
favoriteRouter.post(
  "/",
  requireAuth,
  validate({ body: favoriteBodySchema }),
  postFavorite,
);
favoriteRouter.delete(
  "/:recipeId",
  requireAuth,
  validate({ params: recipeIdParamsSchema }),
  deleteFavoriteByRecipeId,
);
