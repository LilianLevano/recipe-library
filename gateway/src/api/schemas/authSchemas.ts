import { truncates } from "bcryptjs";
import { z } from "zod";

// Shared by register and login: trim and lowercase BEFORE checking the format
const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const registerSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8)
    // bcrypt only uses the first 72 bytes: refuse longer passwords instead of cutting them silently
    .refine((password) => !truncates(password), {
      message: "Password is too long (max 72 bytes",
    }),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().nonempty(),
});
