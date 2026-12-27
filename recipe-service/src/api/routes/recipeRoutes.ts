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

/**
 * @openapi
 * /recipes:
 *   get:
 *     tags: [Recipe-service (internal)]
 *     servers:
 *       - url: http://localhost:3001
 *     summary: List all recipes
 *     parameters:
 *       - in: query
 *         name: search
 *         description: Only recipes with this text in the title (upper or lower case does not matter)
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: The recipes, sorted by title
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 recipes:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Recipe"
 */
recipeRouter.get("/", validate({ query: searchQuerySchema }), getRecipes);

/**
 * @openapi
 * /recipes/{id}:
 *   get:
 *     tags: [Recipe-service (internal)]
 *     servers:
 *       - url: http://localhost:3001
 *     summary: Get one recipe
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     responses:
 *       200:
 *         description: The recipe
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 recipe:
 *                   $ref: "#/components/schemas/Recipe"
 *       400:
 *         description: The id is not a positive whole number
 *       404:
 *         description: Recipe not found
 */
recipeRouter.get("/:id", validate({ params: idParamsSchema }), getRecipeById);

/**
 * @openapi
 * /recipes:
 *   post:
 *     tags: [Recipe-service (internal)]
 *     servers:
 *       - url: http://localhost:3001
 *     summary: Create a recipe
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/RecipeInput"
 *     responses:
 *       201:
 *         description: Recipe created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 recipe:
 *                   $ref: "#/components/schemas/Recipe"
 *       400:
 *         description: Invalid body
 */
recipeRouter.post("/", validate({ body: recipeSchema }), postRecipe);

/**
 * @openapi
 * /recipes/{id}:
 *   put:
 *     tags: [Recipe-service (internal)]
 *     servers:
 *       - url: http://localhost:3001
 *     summary: Replace a recipe
 *     description: The new ingredients replace all the old ones.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/RecipeInput"
 *     responses:
 *       200:
 *         description: Recipe updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 recipe:
 *                   $ref: "#/components/schemas/Recipe"
 *       400:
 *         description: Invalid id or body
 *       404:
 *         description: Recipe not found
 */
recipeRouter.put(
  "/:id",
  validate({ params: idParamsSchema, body: recipeSchema }),
  putRecipe,
);

/**
 * @openapi
 * /recipes/{id}:
 *   delete:
 *     tags: [Recipe-service (internal)]
 *     servers:
 *       - url: http://localhost:3001
 *     summary: Delete a recipe
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     responses:
 *       204:
 *         description: Recipe deleted (empty response)
 *       400:
 *         description: The id is not a positive whole number
 *       404:
 *         description: Recipe not found
 */
recipeRouter.delete(
  "/:id",
  validate({ params: idParamsSchema }),
  deleteRecipeById,
);
