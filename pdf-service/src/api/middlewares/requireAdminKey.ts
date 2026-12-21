import type { Request, Response, NextFunction } from "express";
import { getAdminApiKey } from "../../config";
import { HttpError } from "../errors/HttpError";

// Only the master key (ADMIN_API_KEY) may manage keys
export function requireAdminKey(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const key = req.header("X-API-KEY");

  if (!key) {
    next(new HttpError(401, "API key required"));
    return;
  }

  if (key !== getAdminApiKey()) {
    next(new HttpError(403, "Admin API key required"));
    return;
  }

  next();
}
