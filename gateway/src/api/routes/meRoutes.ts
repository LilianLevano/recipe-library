import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { getMe } from "../controllers/authController";

export const meRouter = Router();

// Logged-in users only: without a valid token, requireAuth answers 401 and getMe never runs
meRouter.get("/", requireAuth, getMe);
