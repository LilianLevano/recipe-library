import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { HttpError } from "../src/api/errors/HttpError";
import { signToken } from "../src/business/tokenService";
import {
  addFavorite,
  removeFavorite,
  toFavoriteDto,
} from "../src/business/favoriteService";
import {
  createFavorite,
  deleteFavorite,
  findFavorite,
  findFavoritesByUser,
} from "../src/data/favoriteRepository";
import { recipeExists } from "../src/data/recipeClient";
import { Prisma, type Favorite } from "../src/generated/prisma/client";

// Replace the data layer with fakes: no database, no recipe-service
vi.mock("../src/data/favoriteRepository", () => ({
  findFavoritesByUser: vi.fn(),
  findFavorite: vi.fn(),
  createFavorite: vi.fn(),
  deleteFavorite: vi.fn(),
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

// A fake database favorite: user 1 saved recipe 3
const favorite: Favorite = {
  id: 10,
  userId: 1,
  recipeId: 3,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

// What the API must send for it: no id, no userId, the date as text (JSON has no Date type)
const PUBLIC_FAVORITE = {
  recipeId: 3,
  createdAt: "2026-01-01T00:00:00.000Z",
};

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("GET /api/favorites", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/favorites");

    expect(res.status).toBe(401);
    expect(findFavoritesByUser).not.toHaveBeenCalled();
  });

  it("returns 200 with my favorites, without id or userId", async () => {
    vi.mocked(findFavoritesByUser).mockResolvedValue([favorite]);

    const res = await request(app)
      .get("/api/favorites")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ favorites: [PUBLIC_FAVORITE] });
    expect(res.body.favorites[0]).not.toHaveProperty("userId");
    expect(findFavoritesByUser).toHaveBeenCalledWith(1);
  });
});

describe("POST /api/favorites", () => {
  it("returns 201 and the new favorite", async () => {
    vi.mocked(recipeExists).mockResolvedValue(true);
    vi.mocked(findFavorite).mockResolvedValue(null);
    vi.mocked(createFavorite).mockResolvedValue(favorite);

    const res = await request(app)
      .post("/api/favorites")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ recipeId: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ favorite: PUBLIC_FAVORITE });
    expect(res.body.favorite).not.toHaveProperty("userId");
    expect(createFavorite).toHaveBeenCalledWith(1, 3);
  });

  it("returns 409 when the recipe is already a favorite", async () => {
    vi.mocked(recipeExists).mockResolvedValue(true);
    vi.mocked(findFavorite).mockResolvedValue(favorite);

    const res = await request(app)
      .post("/api/favorites")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ recipeId: 3 });

    expect(res.status).toBe(409);
    expect(createFavorite).not.toHaveBeenCalled();
  });

  it("returns 409 when another request added it in the meantime", async () => {
    vi.mocked(recipeExists).mockResolvedValue(true);
    vi.mocked(findFavorite).mockResolvedValue(null);
    vi.mocked(createFavorite).mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    const res = await request(app)
      .post("/api/favorites")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ recipeId: 3 });

    expect(res.status).toBe(409);
  });

  it("returns 404 when the recipe does not exist", async () => {
    vi.mocked(recipeExists).mockResolvedValue(false);

    const res = await request(app)
      .post("/api/favorites")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ recipeId: 99 });

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe("Recipe not found");
    expect(createFavorite).not.toHaveBeenCalled();
  });

  it("returns 400 when recipeId is text instead of a number", async () => {
    const res = await request(app)
      .post("/api/favorites")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ recipeId: "3" });

    expect(res.status).toBe(400);
    expect(recipeExists).not.toHaveBeenCalled();
  });

  it("returns 502 when the recipe-service is down", async () => {
    vi.mocked(recipeExists).mockRejectedValue(
      new HttpError(502, "Recipe service unavailable"),
    );

    const res = await request(app)
      .post("/api/favorites")
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ recipeId: 3 });

    expect(res.status).toBe(502);
    expect(createFavorite).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/favorites/:recipeId", () => {
  it("returns 204 and deletes the favorite", async () => {
    vi.mocked(findFavorite).mockResolvedValue(favorite);
    vi.mocked(deleteFavorite).mockResolvedValue(undefined);

    const res = await request(app)
      .delete("/api/favorites/3")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(204);
    // The number 3, not the text "3" from the URL
    expect(deleteFavorite).toHaveBeenCalledWith(1, 3);
  });

  it("returns 404 when the recipe is not a favorite", async () => {
    vi.mocked(findFavorite).mockResolvedValue(null);

    const res = await request(app)
      .delete("/api/favorites/3")
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe("Favorite not found");
    expect(deleteFavorite).not.toHaveBeenCalled();
  });
});

// Unit tests: the service functions are called directly, without HTTP or a token
describe("favoriteService (unit)", () => {
  it("toFavoriteDto keeps only recipeId and createdAt", () => {
    const dto = toFavoriteDto(favorite);

    // createdAt stays a Date here: there is no JSON in between
    expect(dto).toEqual({ recipeId: 3, createdAt: favorite.createdAt });
    expect(dto).not.toHaveProperty("id");
    expect(dto).not.toHaveProperty("userId");
  });

  it("addFavorite throws 404 and saves nothing when the recipe does not exist", async () => {
    vi.mocked(recipeExists).mockResolvedValue(false);

    await expect(addFavorite(1, 99)).rejects.toThrow("Recipe not found");
    expect(createFavorite).not.toHaveBeenCalled();
  });

  it("removeFavorite throws 404 and deletes nothing when the favorite does not exist", async () => {
    vi.mocked(findFavorite).mockResolvedValue(null);

    await expect(removeFavorite(1, 3)).rejects.toThrow("Favorite not found");
    expect(deleteFavorite).not.toHaveBeenCalled();
  });
});
