import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { requireRole } from "../middlewares/requireRole";
import { recipeProxy } from "../middlewares/recipeProxy";

export const recipeRouter = Router();

// Public
recipeRouter.get("/", recipeProxy);
recipeRouter.get("/:id", recipeProxy);

// Admin only: 401 without token, 403 if not admin, otherwise forwarded
recipeRouter.post("/", requireAuth, requireRole("admin"), recipeProxy);
recipeRouter.put("/:id", requireAuth, requireRole("admin"), recipeProxy);
recipeRouter.delete("/:id", requireAuth, requireRole("admin"), recipeProxy);
