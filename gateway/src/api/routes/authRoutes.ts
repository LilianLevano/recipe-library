import { Router } from "express";
import { validate } from "../middlewares/validate";
import { loginSchema, registerSchema } from "../schemas/authSchemas";
import { loginUser, registerUser } from "../controllers/authController";
import { authLimiter } from "../middlewares/rateLimiters";

export const authRouter = Router();

authRouter.post(
  "/register",
  authLimiter,
  validate({ body: registerSchema }),
  registerUser,
);
authRouter.post(
  "/login",
  authLimiter,
  validate({ body: loginSchema }),
  loginUser,
);
