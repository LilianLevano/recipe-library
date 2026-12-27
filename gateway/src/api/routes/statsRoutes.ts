import { Router } from "express";
import { getStats } from "../controllers/statsController";

// /api/stats: public, only two totals and no personal data
export const statsRouter = Router();

/**
 * @openapi
 * /api/stats:
 *   get:
 *     tags: [PDF]
 *     summary: Count the PDFs that were made or failed
 *     description: The pdf-service sends an event (RabbitMQ) for every finished job. The gateway counts them.
 *     responses:
 *       200:
 *         description: The totals
 *         content:
 *           application/json:
 *             example:
 *               stats:
 *                 generated: 3
 *                 failed: 1
 */
statsRouter.get("/", getStats);
