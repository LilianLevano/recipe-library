import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { getMe } from "../controllers/authController";

export const meRouter = Router();

/**
 * @openapi
 * /api/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get the account of the logged-in user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The logged-in user
 *         content:
 *           application/json:
 *             example:
 *               user:
 *                 id: 2
 *                 email: alice@example.com
 *                 role: user
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *       401:
 *         description: Missing, invalid or expired token, or the account no longer exists
 */
// Logged-in users only: without a valid token, requireAuth answers 401 and getMe never runs
meRouter.get("/", requireAuth, getMe);
