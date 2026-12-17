import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../errors/HttpError";

// Reached when no route matched the request
// bv. GET /api/doesNotExist --> status: 404, message: Route not found: GET /api/doesNotExist
export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}
