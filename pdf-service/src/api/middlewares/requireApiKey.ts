import type { Request, Response, NextFunction } from "express";
import { getAdminApiKey } from "../../config";
import { checkApiKey } from "../../business/apiKeyService";
import { HttpError } from "../errors/HttpError";

// Any valid key (Admin or non-revoked key from DB)
export async function requireApiKey(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const key = req.header("X-API-KEY");

  if (!key) {
    next(new HttpError(401, "API key required"));
    return;
  }

  if (key === getAdminApiKey()) {
    next();
    return;
  }

  if (!(await checkApiKey(key))) {
    next(new HttpError(403, "Invalid or revoked API key"));
    return;
  }

  next();
}
