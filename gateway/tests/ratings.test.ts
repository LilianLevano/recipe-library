import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { signToken } from "../src/business/tokenService";
import { getRecipeRating, rateRecipe } from "../src/business/ratingService";
import { getRatingStats, upsertRating } from "../src/data/ratingRepository";
import { recipeExists } from "../src/data/recipeClient";
import { type Rating } from "../src/generated/prisma/client";

// Replace the data layer with fakes: no database, no recipe-service
vi.mock("../src/data/ratingRepository", () => ({
  upsertRating: vi.fn(),
  getRatingStats: vi.fn(),
}));

vi.mock("../src/data/recipeClient", () => ({
  recipeExists: vi.fn(),
}));

// npm test does not load .env: the token functions get a secret of their own
vi.stubEnv("JWT_SECRET", "test-secret-only-for-vitest");

const app = createApp();

// Logged in as user 1
function userToken() {
  return signToken({ userId: 1, role: "user" });
}

// A fake database rating: user 1 gave 4 to recipe 3
const rating: Rating = {
  id: 20,
  userId: 1,
  recipeId: 3,
  score: 4,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("PUT /api/ratings/:recipeId", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).put("/api/ratings/3").send({ score: 4 });

    expect(res.status).toBe(401);
    expect(upsertRating).not.toHaveBeenCalled();
  });

  it("returns 200 with my rating, without id or userId", async () => {
    vi.mocked(recipeExists).mockResolvedValue(true);
    vi.mocked(upsertRating).mockResolvedValue(rating);

    const res = await request(app)
      .put("/api/ratings/3")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ score: 4 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ rating: { recipeId: 3, score: 4 } });
    expect(res.body.rating).not.toHaveProperty("userId");
    expect(upsertRating).toHaveBeenCalledWith(1, 3, 4);
  });

  it("returns 400 for a score of 0 or 6", async () => {
    const tooLow = await request(app)
      .put("/api/ratings/3")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ score: 0 });
    const tooHigh = await request(app)
      .put("/api/ratings/3")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ score: 6 });

    expect(tooLow.status).toBe(400);
    expect(tooHigh.status).toBe(400);
    expect(tooLow.body.error.details[0].path).toBe("body.score");
    expect(tooLow.body.error.details[0].message).toBe(
      "Score must be between 1 and 5",
    );
    expect(tooHigh.body.error.details[0].message).toBe(
      "Score must be between 1 and 5",
    );
    expect(upsertRating).not.toHaveBeenCalled();
  });

  it("returns 404 when the recipe does not exist", async () => {
    vi.mocked(recipeExists).mockResolvedValue(false);

    const res = await request(app)
      .put("/api/ratings/99")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ score: 4 });

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe("Recipe not found");
    expect(upsertRating).not.toHaveBeenCalled();
  });
});

describe("GET /api/ratings/:recipeId", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/ratings/3");

    expect(res.status).toBe(401);
    expect(getRatingStats).not.toHaveBeenCalled();
  });

  it("returns the average rounded to 1 decimal", async () => {
    vi.mocked(getRatingStats).mockResolvedValue({
      average: 3.6666666666666665,
      count: 3,
    });

    const res = await request(app)
      .get("/api/ratings/3")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ recipeId: 3, average: 3.7, count: 3 });
  });

  it("returns null as average when there are no ratings", async () => {
    vi.mocked(getRatingStats).mockResolvedValue({ average: null, count: 0 });

    const res = await request(app)
      .get("/api/ratings/3")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ recipeId: 3, average: null, count: 0 });
  });

  it("returns 400 for a recipeId that is not a number", async () => {
    const res = await request(app)
      .get("/api/ratings/abc")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(400);
    expect(getRatingStats).not.toHaveBeenCalled();
  });
});

// Unit tests: the service functions are called directly, without HTTP or a token
describe("ratingService (unit)", () => {
  it("getRecipeRating rounds 4.25 to 4.3", async () => {
    vi.mocked(getRatingStats).mockResolvedValue({ average: 4.25, count: 4 });

    const result = await getRecipeRating(3);

    expect(result).toEqual({ recipeId: 3, average: 4.3, count: 4 });
    expect(getRatingStats).toHaveBeenCalledWith(3);
  });

  it("rateRecipe throws 404 and saves nothing when the recipe does not exist", async () => {
    vi.mocked(recipeExists).mockResolvedValue(false);

    await expect(rateRecipe(1, 99, 4)).rejects.toThrow("Recipe not found");
    expect(upsertRating).not.toHaveBeenCalled();
  });
});
