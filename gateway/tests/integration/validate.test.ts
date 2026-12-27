import express from "express";
import request from "supertest";
import { describe, it, expect } from "vitest";
import { z } from "zod";
import { validate } from "../../src/api/middlewares/validate";
import { errorHandler } from "../../src/api/middlewares/errorHandler";

// A tiny app that only exists for these tests: one route protected by validate()
function createTestApp() {
  const app = express();
  app.use(express.json());

  const bodySchema = z.object({
    title: z.string().min(1),
    servings: z.number().int().positive(),
  });

  app.post("/recipes", validate({ body: bodySchema }), (req, res) => {
    res.json(req.body);
  });

  app.use(errorHandler);
  return app;
}

describe("validate middleware", () => {
  it("returns 400 with readable details when the body is invalid", async () => {
    const res = await request(createTestApp())
      .post("/recipes")
      .send({ title: "", servings: "four" });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("Validation failed");
    expect(res.body.error.details).toEqual([
      { path: "body.title", message: expect.any(String) },
      { path: "body.servings", message: expect.any(String) },
    ]);
  });

  it("gives the controller the validated body, without unkown fields", async () => {
    const res = await request(createTestApp())
      .post("/recipes")
      .send({ title: "Pancakes", servings: 4, role: "admin" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ title: "Pancakes", servings: 4 });
  });
});
