import { Router } from "express";
import { getHealthStatus } from "../controllers/healthController";

export const healthRouter = Router();

/**
 * @openapi
 * /api/health:
 *   get:
 *     tags: [Health]
 *     summary: Check if the gateway and its database are up
 *     responses:
 *       200:
 *         description: The database is up
 *       503:
 *         description: The database is down
 */
healthRouter.get("/", getHealthStatus);
