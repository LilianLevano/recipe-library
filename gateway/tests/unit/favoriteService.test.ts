import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addFavorite,
  removeFavorite,
  toFavoriteDto,
} from "../../src/business/favoriteService";
import {
  createFavorite,
  deleteFavorite,
  findFavorite,
} from "../../src/data/favoriteRepository";
import { recipeExists } from "../../src/data/recipeClient";
import type { Favorite } from "../../src/generated/prisma/client";

// Replace the data layer with fakes: no database, no recipe-service
vi.mock("../../src/data/favoriteRepository", () => ({
  findFavoritesByUser: vi.fn(),
  findFavorite: vi.fn(),
  createFavorite: vi.fn(),
  deleteFavorite: vi.fn(),
}));

vi.mock("../../src/data/recipeClient", () => ({
  recipeExists: vi.fn(),
}));

// A fake database favorite: user 1 saved recipe 3
const favorite: Favorite = {
  id: 10,
  userId: 1,
  recipeId: 3,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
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
