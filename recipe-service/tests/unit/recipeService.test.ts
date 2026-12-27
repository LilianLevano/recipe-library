import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addRecipe,
  editRecipe,
  getRecipe,
  removeRecipe,
} from "../../src/business/recipeService";
import {
  createRecipe,
  deleteRecipe,
  findRecipeById,
  updateRecipe,
  type RecipeInput,
  type RecipeWithIngredients,
} from "../../src/data/recipeRepository";
import { Prisma } from "../../src/generated/prisma/client";

// Replace the data layer with fakes: no DB
vi.mock("../../src/data/recipeRepository", () => ({
  findRecipes: vi.fn(),
  findRecipeById: vi.fn(),
  createRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  deleteRecipe: vi.fn(),
}));

// What the service receives
const input: RecipeInput = {
  title: "Pancakes",
  instructions: "Mix and bake.",
  prepTimeMinutes: 20,
  servings: 4,
  ingredients: [{ name: "flour", quantity: 250, unit: "g" }],
};

// What the database returns: the ingredient also has a recipeId
const pancakes: RecipeWithIngredients = {
  id: 1,
  title: "Pancakes",
  description: null,
  instructions: "Mix and bake.",
  prepTimeMinutes: 20,
  servings: 4,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  ingredients: [
    { id: 10, name: "flour", quantity: 250, unit: "g", recipeId: 1 },
  ],
};

// The error Prisma throws when update or delete finds no record
function recordNotFound() {
  return new Prisma.PrismaClientKnownRequestError("Record not found", {
    code: "P2025",
    clientVersion: "test",
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("recipeService (unit)", () => {
  it("addRecipe saves the recipe and hides recipeId", async () => {
    vi.mocked(createRecipe).mockResolvedValue(pancakes);

    const recipe = await addRecipe(input);

    expect(createRecipe).toHaveBeenCalledWith(input);
    expect(recipe.id).toBe(1);
    expect(recipe.ingredients[0]).not.toHaveProperty("recipeId");
  });

  it("getRecipe throws when the recipe does not exist", async () => {
    vi.mocked(findRecipeById).mockResolvedValue(null);

    await expect(getRecipe(999)).rejects.toThrow("Recipe not found");
  });

  it("editRecipe updates the recipe with the new data", async () => {
    vi.mocked(updateRecipe).mockResolvedValue(pancakes);

    const recipe = await editRecipe(1, input);

    expect(updateRecipe).toHaveBeenCalledWith(1, input);
    expect(recipe.title).toEqual(pancakes.title);
  });

  it("removeRecipe throws when the recipe does not exist", async () => {
    vi.mocked(deleteRecipe).mockRejectedValue(recordNotFound());

    await expect(removeRecipe(999)).rejects.toThrow("Recipe not found");
  });
});
