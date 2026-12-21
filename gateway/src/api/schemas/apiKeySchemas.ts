import { z } from "zod";

// The body of POST /api/admin/api-keys (same rules as the pdf-service)
export const apiKeyBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(50, "Name must be at most 50 characters"),
});
