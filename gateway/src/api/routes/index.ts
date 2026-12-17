import { Router } from "express";
import { healthRouter } from "./healthRoutes";

// Every /api route is registered here
export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
