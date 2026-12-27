import request from "supertest";
import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { recipeProxy } from "../../src/api/middlewares/recipeProxy";
import { signToken } from "../../src/business/tokenService";

// Replace the proxy with a fake: these tests never reach a real recipe-service.
// If the fake was called, the request got through requireAuth and requireRole
vi.mock("../../src/api/middlewares/recipeProxy", () => ({
  recipeProxy: vi.fn((_req: Request, res: Response) => {
    res.status(200).json({ forwarded: true });
  }),
}));

// npm test does not load .env: the token functions get a secret of their own
vi.stubEnv("JWT_SECRET", "test-secret-only-for-vitest");

const app = createApp();

function userToken() {
  return signToken({ userId: 1, role: "user" });
}

function adminToken() {
  return signToken({ userId: 2, role: "admin" });
}

beforeEach(() => {
  // Forget the calls made in the previous test, keep the fake answer
  vi.clearAllMocks();
});

describe("GET /api/recipes (public)", () => {
  it("forwards GET /api/recipes without a token", async () => {
    const res = await request(app).get("/api/recipes");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ forwarded: true });
    expect(recipeProxy).toHaveBeenCalledTimes(1);
  });

  it("forwards GET /api/recipes/1 without a token", async () => {
    const res = await request(app).get("/api/recipes/1");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ forwarded: true });
    expect(recipeProxy).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/recipes (admin only)", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).post("/api/recipes");

    expect(res.status).toBe(401);
    expect(recipeProxy).not.toHaveBeenCalled();
  });

  it("returns 403 with a user token", async () => {
    const res = await request(app)
      .post("/api/recipes")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(403);
    expect(recipeProxy).not.toHaveBeenCalled();
  });

  it("forwards with an admin token", async () => {
    const res = await request(app)
      .post("/api/recipes")
      .set("Authorization", `Bearer ${adminToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ forwarded: true });
    expect(recipeProxy).toHaveBeenCalledTimes(1);
  });
});

describe("PUT /api/recipes/:id (admin only)", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).put("/api/recipes/1");

    expect(res.status).toBe(401);
    expect(recipeProxy).not.toHaveBeenCalled();
  });

  it("returns 403 with a user token", async () => {
    const res = await request(app)
      .put("/api/recipes/1")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(403);
    expect(recipeProxy).not.toHaveBeenCalled();
  });

  it("forwards with an admin token", async () => {
    const res = await request(app)
      .put("/api/recipes/1")
      .set("Authorization", `Bearer ${adminToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ forwarded: true });
    expect(recipeProxy).toHaveBeenCalledTimes(1);
  });
});

describe("DELETE /api/recipes/:id (admin only)", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).delete("/api/recipes/1");

    expect(res.status).toBe(401);
    expect(recipeProxy).not.toHaveBeenCalled();
  });

  it("returns 403 with a user token", async () => {
    const res = await request(app)
      .delete("/api/recipes/1")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(403);
    expect(recipeProxy).not.toHaveBeenCalled();
  });

  it("forwards with an admin token", async () => {
    const res = await request(app)
      .delete("/api/recipes/1")
      .set("Authorization", `Bearer ${adminToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ forwarded: true });
    expect(recipeProxy).toHaveBeenCalledTimes(1);
  });
});
