import { Router } from "express";
import { healthRouter } from "./healthRoutes";
import { authRouter } from "./authRoutes";
import { meRouter } from "./meRoutes";
import { recipeRouter } from "./recipeRoutes";
import { favoriteRouter } from "./favoriteRoutes";
import { ratingRouter } from "./ratingRoutes";
import { apiKeyRouter } from "./apiKeyRoutes";
import { statsRouter } from "./statsRoutes";
import { pdfJobRouter } from "./pdfJobRoutes";

// Every /api route is registered here
export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/me", meRouter);
apiRouter.use("/recipes", recipeRouter);
apiRouter.use("/favorites", favoriteRouter);
apiRouter.use("/ratings", ratingRouter);
apiRouter.use("/admin/api-keys", apiKeyRouter);
apiRouter.use("/stats", statsRouter);
apiRouter.use("/pdf/jobs", pdfJobRouter);
