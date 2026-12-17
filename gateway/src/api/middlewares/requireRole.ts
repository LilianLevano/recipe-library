import type { Request, Response, NextFunction } from "express";
import type { Role } from "../../generated/prisma/enums";
import { HttpError } from "../errors/HttpError";

// Builds a middleware that only lets users with one of the given roles through.
// Always put it AFTER requireAuth: it needs req.user
// Usage: requireRole("admin") or requireRole("admin", "user")
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    // Safety net: without requireAuth before us, we don't know who is calling
    if (!req.user) {
      next(new HttpError(401, "Authentication required"));
      return;
    }

    // We know who you are, but you are not allowed
    if (!roles.includes(req.user.role)) {
      next(new HttpError(403, "Insufficient permissions"));
      return;
    }

    next();
  };
}
