import type { Request, Response } from "express";
import { getCurrentUser, login, register } from "../../business/authService";
import { HttpError } from "../errors/HttpError";

// POST /api/auth/register
// req.body was already checked and cleaned by validate(registerSchema)
export async function registerUser(req: Request, res: Response) {
  const user = await register(req.body);

  return res.status(201).json({ user });
}

// POST /api/auth/login
export async function loginUser(req: Request, res: Response) {
  const { token, user } = await login(req.body);

  return res.status(200).json({ token, user });
}

// GET /api/me (behind requireAuth)
export async function getMe(req: Request, res: Response) {
  // requireAuth always fills req.user; this check also tells TypeScript it is defined
  if (!req.user) {
    throw new HttpError(401, "Authentication required");
  }

  const user = await getCurrentUser(req.user.userId);
  res.status(200).json({ user });
}
