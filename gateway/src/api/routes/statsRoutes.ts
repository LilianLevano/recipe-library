import { Router } from "express";
import { getStats } from "../controllers/statsController";

// /api/stats: public, only two totals and no personal data
export const statsRouter = Router();

statsRouter.get("/", getStats);
