import { Router } from "express";
import { validate } from "../middlewares/validate";
import { loginSchema, registerSchema } from "../schemas/authSchemas";
import { loginUser, registerUser } from "../controllers/authController";

export const authRouter = Router();

authRouter.post("/register", validate({ body: registerSchema }), registerUser);
authRouter.post("/login", validate({ body: loginSchema }), loginUser);
