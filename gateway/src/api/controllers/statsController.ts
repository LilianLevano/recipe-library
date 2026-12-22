import type { Request, Response } from "express";
import { getPdfStats } from "../../business/pdfStatService";

// GET /api/stats
export async function getStats(_req: Request, res: Response) {
  const stats = await getPdfStats();

  return res.status(200).json({ stats });
}
