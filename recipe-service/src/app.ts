import express from "express";
import { recipeRouter } from "./api/routes/recipeRoutes";
import { notFound } from "./api/middlewares/notFound";
import { errorHandler } from "./api/middlewares/errorHandler";

export function createApp() {
  const app = express();

  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ service: "recipe-service", status: "ok" });
  });

  app.use("/recipes", recipeRouter);

  app.use(notFound);

  app.use(errorHandler);

  return app;
}
