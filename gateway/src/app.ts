import express from "express";
import path from "node:path";
import { notFound } from "./api/middlewares/notFound";
import { errorHandler } from "./api/middlewares/errorHandler";
import { apiRouter } from "./api/routes";
import { generalLimiter } from "./api/middlewares/rateLimiters";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./swagger";

// Works from boht src/ (tsx) and dist/ (compiled)
const publicDir = path.join(__dirname, "..", "public");

export function createApp() {
  const app = express();

  // Limit every /api request per IP (static files and /health are not counted)
  app.use("/api", generalLimiter);

  // Parse JSON request bodies into req.body
  app.use(express.json());

  // Serve the front-end files
  app.use(express.static(publicDir));

  // API documentation page (Swagger UI)
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  /**
   * @openapi
   * /health:
   *   get:
   *     tags: [Health]
   *     summary: Check if a service is running
   *     description: Every service has this route. It does not check the database.
   *     servers:
   *       - url: http://localhost:3000
   *         description: Gateway
   *       - url: http://localhost:3001
   *         description: Recipe-service
   *       - url: http://localhost:3002
   *         description: PDF-service
   *     responses:
   *       200:
   *         description: The service is running
   *         content:
   *           application/json:
   *             example:
   *               service: gateway
   *               status: ok
   */
  // Kept for the Docker checks done earlier: only says the process is alive
  app.get("/health", (_req, res) => {
    res.json({ service: "gateway", status: "ok" });
  });

  // All API routes
  app.use("/api", apiRouter);

  // After all routes: only reached when no /api route matched
  app.use("/api", notFound);

  // Always last: every error ends up here if nothing else catched it
  app.use(errorHandler);

  return app;
}
