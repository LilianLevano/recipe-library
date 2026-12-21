import { z } from "zod";

// The body of POST /keys
export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(50, "Name must be at most 50 characters"),
});

// The :id in /keys/:id (always text in a URL, so we convert it to a number)
export const idParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});
