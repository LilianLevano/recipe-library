import express from "express";
import path from "node:path";
import { notFound } from "./api/middlewares/notFound";
import { errorHandler } from "./api/middlewares/errorHandler";
import { apiRouter } from "./api/routes";
import { generalLimiter } from "./api/middlewares/rateLimiters";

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
