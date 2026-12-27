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

/**
 * @openapi
 * /api/favorites:
 *   get:
 *     tags: [Favorites]
 *     summary: List my favorites
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The favorites of the logged-in user, newest first
 *         content:
 *           application/json:
 *             example:
 *               favorites:
 *                 - recipeId: 1
 *                   createdAt: "2026-12-27T13:00:00.000Z"
 *       401:
 *         description: Missing, invalid or expired token
 */
favoriteRouter.get("/", requireAuth, getFavorites);

/**
 * @openapi
 * /api/favorites:
 *   post:
 *     tags: [Favorites]
 *     summary: Add a recipe to my favorites
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [recipeId]
 *             properties:
 *               recipeId:
 *                 type: integer
 *                 minimum: 1
 *                 example: 1
 *     responses:
 *       201:
 *         description: Favorite added
 *         content:
 *           application/json:
 *             example:
 *               favorite:
 *                 recipeId: 1
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *       400:
 *         description: Invalid body
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: Recipe not found
 *       409:
 *         description: This recipe is already in your favorites
 *       502:
 *         description: The recipe-service is unavailable
 *       504:
 *         description: The recipe-service did not answer within 5 seconds
 */
favoriteRouter.post(
  "/",
  requireAuth,
  validate({ body: favoriteBodySchema }),
  postFavorite,
);

/**
 * @openapi
 * /api/favorites/{recipeId}:
 *   delete:
 *     tags: [Favorites]
 *     summary: Remove a recipe from my favorites
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: recipeId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     responses:
 *       204:
 *         description: Favorite removed (empty response)
 *       400:
 *         description: The recipeId is not a positive whole number
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: This recipe is not in your favorites
 */
favoriteRouter.delete(
  "/:recipeId",
  requireAuth,
  validate({ params: recipeIdParamsSchema }),
  deleteFavoriteByRecipeId,
);
