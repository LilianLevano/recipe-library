import { z } from "zod";

// The agreement between the gateway (client) and the pdf-service (server).
// Only used in the tests of both sides: if one side changes, its test fails.
// strictObject: a missing field fails, and an extra field fails too

// Body of POST /jobs
export const jobRequestContract = z.strictObject({
  type: z.enum(["recipe", "shoppingList"]),
  recipes: z
    .array(
      z.strictObject({
        title: z.string(),
        servings: z.number(),
        prepTimeMinutes: z.number(),
        instructions: z.string(),
        ingredients: z
          .array(
            z.strictObject({
              name: z.string(),
              quantity: z.number().nullable(),
              unit: z.string().nullable(),
            }),
          )
          .min(1),
      }),
    )
    .min(1)
    .max(10),
});

// Answer of POST /jobs (202) and GET /jobs/:id (200). In JSON, dates are text
export const jobResponseContract = z.strictObject({
  job: z.strictObject({
    id: z.uuid(),
    type: z.enum(["recipe", "shoppingList"]),
    status: z.enum(["pending", "done", "failed"]),
    error: z.string().nullable(),
    createdAt: z.iso.datetime(),
    finishedAt: z.iso.datetime().nullable(),
  }),
});

// Every error: 400, 401, 403, 404, 409
export const errorResponseContract = z.strictObject({
  error: z.strictObject({
    status: z.number(),
    message: z.string(),
    details: z.array(z.unknown()).optional(),
  }),
});
