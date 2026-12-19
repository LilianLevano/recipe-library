import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { validate } from "../middlewares/validate";
import { ratingBodySchema } from "../schemas/ratingSchemas";
import { recipeIdParamsSchema } from "../schemas/paramsSchemas";
import {
  getRatingByRecipeId,
  putRating,
} from "../controllers/ratingController";

// /api/ratings: logged-in users only (choice 1A)
export const ratingRouter = Router();

ratingRouter.get(
  "/:recipeId",
  requireAuth,
  validate({ params: recipeIdParamsSchema }),
  getRatingByRecipeId,
);
ratingRouter.put(
  "/:recipeId",
  requireAuth,
  validate({ params: recipeIdParamsSchema, body: ratingBodySchema }),
  putRating,
);
