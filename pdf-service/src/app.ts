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

  app.get("/ping", requireApiKey, (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/jobs", pdfJobRouter);

  app.use("/keys", apiKeyRouter);

  app.use(notFound);

  app.use(errorHandler);

  return app;
}
