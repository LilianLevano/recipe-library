import type { Request, Response } from "express";
import { getHealth } from "../../business/healthService";

// HTTP part only: 200 when the DB is up, 503 (service unavailable) otherwise
export async function getHealthStatus(_req: Request, res: Response) {
  const health = await getHealth();
  const statusCode = health.database === "up" ? 200 : 503;
  res.status(statusCode).json(health);
}
