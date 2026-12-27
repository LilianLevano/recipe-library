import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRecipeRating, rateRecipe } from "../../src/business/ratingService";
import { getRatingStats, upsertRating } from "../../src/data/ratingRepository";
import { recipeExists } from "../../src/data/recipeClient";

// Replace the data layer with fakes: no database, no recipe-service
vi.mock("../../src/data/ratingRepository", () => ({
  upsertRating: vi.fn(),
  getRatingStats: vi.fn(),
}));

vi.mock("../../src/data/recipeClient", () => ({
  recipeExists: vi.fn(),
}));

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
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
