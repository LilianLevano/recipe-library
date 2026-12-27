import type { Server } from "node:http";
import express from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { signToken } from "../../src/business/tokenService";

// recipeProxy reads this address when it is imported.
// vi.hoisted runs before the imports, so the address is ready in time
vi.hoisted(() => {
  process.env.RECIPE_SERVICE_URL = "http://127.0.0.1:3999";
});

vi.stubEnv("JWT_SECRET", "test-secret-only-for-vitest");

const app = createApp();

function adminToken() {
  return signToken({ userId: 2, role: "admin" });
}

// Tiny fake recipe service: it sends back what it received
const fakeRecipeService = express();
fakeRecipeService.use(express.json());

fakeRecipeService.get("/recipes", (req, res) => {
  res.json({ search: req.query.search });
});

fakeRecipeService.post("/recipes", (req, res) => {
  res.status(201).json({ recipe: req.body });
});

describe("recipeProxy when the recipe-service is up", () => {
  let server: Server;

  beforeAll(() => {
    server = fakeRecipeService.listen(3999);
  });

  afterAll(() => {
    server.close();
  });

  it("forwards GET /api/recipes with the search", async () => {
    const res = await request(app).get("/api/recipes?search=pancake");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ search: "pancake" });
  });

  it("forwards the body of a POST from an admin", async () => {
    const recipe = { title: "Pancake", servings: 3 };

    const res = await request(app)
      .post("/api/recipes")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send(recipe);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ recipe: recipe });
  });
});

describe("recipeProxy when the recipe-service is down", () => {
  it("returns 502 with a JSON error", async () => {
    const res = await request(app).get("/api/recipes");

    expect(res.status).toBe(502);
    expect(res.body.error.message).toEqual("Recipe service unavailable");
  });
});
