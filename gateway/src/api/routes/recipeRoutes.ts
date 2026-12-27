import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { requireRole } from "../middlewares/requireRole";
import { recipeProxy } from "../middlewares/recipeProxy";

export const recipeRouter = Router();

/**
 * @openapi
 * components:
 *   schemas:
 *     RecipeInput:
 *       type: object
 *       required: [title, instructions, prepTimeMinutes, servings, ingredients]
 *       properties:
 *         title:
 *           type: string
 *           example: Pancakes
 *         description:
 *           type: string
 *           nullable: true
 *           example: Simple pancakes for breakfast
 *         instructions:
 *           type: string
 *           example: Mix everything and bake in a hot pan.
 *         prepTimeMinutes:
 *           type: integer
 *           minimum: 1
 *           example: 20
 *         servings:
 *           type: integer
 *           minimum: 1
 *           example: 4
 *         ingredients:
 *           type: array
 *           minItems: 1
 *           items:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: flour
 *               quantity:
 *                 type: number
 *                 nullable: true
 *                 example: 250
 *               unit:
 *                 type: string
 *                 nullable: true
 *                 example: g
 *     Recipe:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         title:
 *           type: string
 *           example: Pancakes
 *         description:
 *           type: string
 *           nullable: true
 *           example: Simple pancakes for breakfast
 *         instructions:
 *           type: string
 *           example: Mix everything and bake in a hot pan.
 *         prepTimeMinutes:
 *           type: integer
 *           example: 20
 *         servings:
 *           type: integer
 *           example: 4
 *         createdAt:
 *           type: string
 *           example: "2026-12-27T13:00:00.000Z"
 *         updatedAt:
 *           type: string
 *           example: "2026-12-27T13:00:00.000Z"
 *         ingredients:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: integer
 *                 example: 1
 *               name:
 *                 type: string
 *                 example: flour
 *               quantity:
 *                 type: number
 *                 nullable: true
 *                 example: 250
 *               unit:
 *                 type: string
 *                 nullable: true
 *                 example: g
 */

// Public
/**
 * @openapi
 * /api/recipes:
 *   get:
 *     tags: [Recipes]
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
 *       502:
 *         description: The recipe-service is unavailable
 */
recipeRouter.get("/", recipeProxy);

/**
 * @openapi
 * /api/recipes/{id}:
 *   get:
 *     tags: [Recipes]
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
 *       502:
 *         description: The recipe-service is unavailable
 */
recipeRouter.get("/:id", recipeProxy);

// Admin only: 401 without token, 403 if not admin, otherwise forwarded
/**
 * @openapi
 * /api/recipes:
 *   post:
 *     tags: [Recipes]
 *     summary: Create a recipe (admin)
 *     security:
 *       - bearerAuth: []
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
 *       401:
 *         description: Missing, invalid or expired token
 *       403:
 *         description: Logged in, but not an admin
 *       502:
 *         description: The recipe-service is unavailable
 */
recipeRouter.post("/", requireAuth, requireRole("admin"), recipeProxy);

/**
 * @openapi
 * /api/recipes/{id}:
 *   put:
 *     tags: [Recipes]
 *     summary: Replace a recipe (admin)
 *     description: The new ingredients replace all the old ones.
 *     security:
 *       - bearerAuth: []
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
 *       401:
 *         description: Missing, invalid or expired token
 *       403:
 *         description: Logged in, but not an admin
 *       404:
 *         description: Recipe not found
 *       502:
 *         description: The recipe-service is unavailable
 */
recipeRouter.put("/:id", requireAuth, requireRole("admin"), recipeProxy);

/**
 * @openapi
 * /api/recipes/{id}:
 *   delete:
 *     tags: [Recipes]
 *     summary: Delete a recipe (admin)
 *     security:
 *       - bearerAuth: []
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
 *       401:
 *         description: Missing, invalid or expired token
 *       403:
 *         description: Logged in, but not an admin
 *       404:
 *         description: Recipe not found
 *       502:
 *         description: The recipe-service is unavailable
 */
recipeRouter.delete("/:id", requireAuth, requireRole("admin"), recipeProxy);
