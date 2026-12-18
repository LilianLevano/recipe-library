import { Router } from "express";
import { validate } from "../middlewares/validate";
import {
  idParamsSchema,
  recipeSchema,
  searchQuerySchema,
} from "../schemas/recipeSchema";
import {
  deleteRecipeById,
  getRecipeById,
  getRecipes,
  postRecipe,
  putRecipe,
} from "../controllers/recipeController";

// /recipes
export const recipeRouter = Router();

recipeRouter.get("/", validate({ query: searchQuerySchema }), getRecipes);
recipeRouter.get("/:id", validate({ params: idParamsSchema }), getRecipeById);
recipeRouter.post("/", validate({ body: recipeSchema }), postRecipe);
recipeRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: recipeSchema }),
  putRecipe,
);
recipeRouter.delete(
  "/:id",
  validate({ params: idParamsSchema }),
  deleteRecipeById,
);
