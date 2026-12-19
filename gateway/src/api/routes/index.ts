import { Router } from "express";
import { healthRouter } from "./healthRoutes";
import { authRouter } from "./authRoutes";
import { meRouter } from "./meRoutes";
import { recipeRouter } from "./recipeRoutes";

// Every /api route is registered here
export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/me", meRouter);
apiRouter.use("/recipes", recipeRouter);
