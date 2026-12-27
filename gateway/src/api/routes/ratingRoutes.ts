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

/**
 * @openapi
 * /api/ratings/{recipeId}:
 *   get:
 *     tags: [Ratings]
 *     summary: Get the average score of a recipe
 *     description: Without ratings, average is null and count is 0 (also when the recipe does not exist).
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
 *       200:
 *         description: The average (rounded to 1 decimal) and the number of ratings
 *         content:
 *           application/json:
 *             example:
 *               recipeId: 1
 *               average: 4.5
 *               count: 2
 *       400:
 *         description: The recipeId is not a positive whole number
 *       401:
 *         description: Missing, invalid or expired token
 */
ratingRouter.get(
  "/:recipeId",
  requireAuth,
  validate({ params: recipeIdParamsSchema }),
  getRatingByRecipeId,
);

/**
 * @openapi
 * /api/ratings/{recipeId}:
 *   put:
 *     tags: [Ratings]
 *     summary: Rate a recipe from 1 to 5
 *     description: Rating the same recipe again replaces your previous score.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: recipeId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [score]
 *             properties:
 *               score:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 4
 *     responses:
 *       200:
 *         description: Rating saved
 *         content:
 *           application/json:
 *             example:
 *               rating:
 *                 recipeId: 1
 *                 score: 4
 *       400:
 *         description: Invalid recipeId or score
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: Recipe not found
 *       502:
 *         description: The recipe-service is unavailable
 *       504:
 *         description: The recipe-service did not answer within 5 seconds
 */
ratingRouter.put(
  "/:recipeId",
  requireAuth,
  validate({ params: recipeIdParamsSchema, body: ratingBodySchema }),
  putRating,
);
