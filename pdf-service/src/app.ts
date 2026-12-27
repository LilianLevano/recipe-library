import express from "express";
import { apiKeyRouter } from "./api/routes/apiKeyRoutes";
import { requireApiKey } from "./api/middlewares/requireApiKey";
import { notFound } from "./api/middlewares/notFound";
import { errorHandler } from "./api/middlewares/errorHandler";
import { pdfJobRouter } from "./api/routes/pdfJobRoutes";

export function createApp() {
  const app = express();

  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ service: "pdf-service", status: "ok" });
  });

  /**
   * @openapi
   * /ping:
   *   get:
   *     tags: [PDF-service (external)]
   *     servers:
   *       - url: http://localhost:3002
   *     summary: Check if an API key works
   *     security:
   *       - apiKeyAuth: []
   *     responses:
   *       200:
   *         description: The key is valid
   *         content:
   *           application/json:
   *             example:
   *               status: ok
   *       401:
   *         description: No X-API-Key header
   *       403:
   *         description: Unknown or revoked API key
   */
  app.get("/ping", requireApiKey, (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/jobs", pdfJobRouter);

  app.use("/keys", apiKeyRouter);

  app.use(notFound);

  app.use(errorHandler);

  return app;
}
