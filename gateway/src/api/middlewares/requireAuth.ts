import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../../business/tokenService";
import { HttpError } from "../errors/HttpError";

// Lets the request through only with a valid "Authorization: Bearer <token>" header,
// and fills req.user so the next handlers know who is calling
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  // Expected form: "Bearer eyJhbGci..."
  const [scheme, token] = header?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) {
    next(new HttpError(401, "Authentication required"));
    return;
  }

  try {
    req.user = verifyToken(token);
  } catch {
    next(new HttpError(401, "Invalid or expired token"));
    return;
  }

  next();
}
