import { Router } from "express";
import { validate } from "../middlewares/validate";
import { loginSchema, registerSchema } from "../schemas/authSchemas";
import { loginUser, registerUser } from "../controllers/authController";
import { authLimiter } from "../middlewares/rateLimiters";

export const authRouter = Router();

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Create an account
 *     description: New accounts always get the role "user".
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: alice@example.com
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 example: Secret123!
 *     responses:
 *       201:
 *         description: Account created (the password is never sent back)
 *         content:
 *           application/json:
 *             example:
 *               user:
 *                 id: 2
 *                 email: alice@example.com
 *                 role: user
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *       400:
 *         description: Invalid email or password format
 *       409:
 *         description: Email already in use
 *       429:
 *         description: More than 10 login or register attempts in 15 minutes
 */
authRouter.post(
  "/register",
  authLimiter,
  validate({ body: registerSchema }),
  registerUser,
);

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in and get a token
 *     description: Copy the token, click Authorize at the top of the page and paste it there.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: alice@example.com
 *               password:
 *                 type: string
 *                 example: Secret123!
 *     responses:
 *       200:
 *         description: Logged in
 *         content:
 *           application/json:
 *             example:
 *               token: eyJhbGciOiJIUzI1NiJ9...
 *               user:
 *                 id: 2
 *                 email: alice@example.com
 *                 role: user
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *       400:
 *         description: Invalid email format or empty password
 *       401:
 *         description: Wrong email or password
 *       429:
 *         description: More than 10 login or register attempts in 15 minutes
 */
authRouter.post(
  "/login",
  authLimiter,
  validate({ body: loginSchema }),
  loginUser,
);
