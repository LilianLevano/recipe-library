import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import {
  createRecipe,
  deleteRecipe,
  findRecipeById,
  findRecipes,
  updateRecipe,
  type RecipeWithIngredients,
} from "../../src/data/recipeRepository";
import { Prisma } from "../../src/generated/prisma/client";

// Replace the data layer with fakes: these tests never touch a real database
vi.mock("../../src/data/recipeRepository", () => ({
  findRecipes: vi.fn(),
  findRecipeById: vi.fn(),
  createRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  deleteRecipe: vi.fn(),
}));

const app = createApp();

// A recipe as the repository returns it: the ingredients still have a recipeId
const pancakes: RecipeWithIngredients = {
  id: 1,
  title: "Pancakes",
  description: null,
  instructions: "Mix everything, bake in a hot pan.",
  prepTimeMinutes: 20,
  servings: 4,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  ingredients: [
    { id: 10, name: "flour", quantity: 250, unit: "g", recipeId: 1 },
    { id: 11, name: "egg", quantity: 2, unit: null, recipeId: 1 },
  ],
};

// A body that passes recipeSchema
const validBody = {
  title: "Pancakes",
  instructions: "Mix everything, bake in a hot pan.",
  prepTimeMinutes: 20,
  servings: 4,
  ingredients: [
    { name: "flour", quantity: 250, unit: "g" },
    { name: "egg", quantity: 2 },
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
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("GET /recipes", () => {
  it("passes the search to the repository and hides recipeId", async () => {
    vi.mocked(findRecipes).mockResolvedValue([pancakes]);

    const res = await request(app).get("/recipes?search=pan");

    expect(res.status).toBe(200);
    expect(findRecipes).toHaveBeenCalledWith("pan");
    expect(res.body.recipes).toHaveLength(1);
    // toEqual fails if there is an extra key, so this also checks that recipeId is gone
    expect(res.body.recipes[0].ingredients[0]).toEqual({
      id: 10,
      name: "flour",
      quantity: 250,
      unit: "g",
    });
  });
});

describe("GET /recipes/:id", () => {
  it("returns 404 when the recipe does not exist", async () => {
    vi.mocked(findRecipeById).mockResolvedValue(null);

    const res = await request(app).get("/recipes/999");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { status: 404, message: "Recipe not found" },
    });
  });

  it("returns 400 when the id is not a number", async () => {
    const res = await request(app).get("/recipes/abc");

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe("params.id");
    expect(findRecipeById).not.toHaveBeenCalled();
  });
});

describe("POST /recipes", () => {
  it("returns 400 and saves nothing when the body is invalid", async () => {
    // Same body, but with an empty title
    const res = await request(app)
      .post("/recipes")
      .send({ ...validBody, title: "" });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe("body.title");
    expect(createRecipe).not.toHaveBeenCalled();
  });

  it("returns 201 with the created recipe", async () => {
    vi.mocked(createRecipe).mockResolvedValue(pancakes);

    const res = await request(app).post("/recipes").send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.recipe.id).toBe(1);
    expect(createRecipe).toHaveBeenCalledWith(validBody);
  });
});

describe("PUT /recipes/:id", () => {
  it("sends the whole new ingredient list and returns the updated recipe", async () => {
    const newBody = {
      ...validBody,
      ingredients: [{ name: "buckwheat flour", quantity: 200, unit: "g" }],
    };
    vi.mocked(updateRecipe).mockResolvedValue({
      ...pancakes,
      ingredients: [
        {
          id: 12,
          name: "buckwheat flour",
          quantity: 200,
          unit: "g",
          recipeId: 1,
        },
      ],
    });

    const res = await request(app).put("/recipes/1").send(newBody);

    expect(res.status).toBe(200);
    // The id from the URL arrives as a number, together with the full new list
    expect(updateRecipe).toHaveBeenCalledWith(1, newBody);
    expect(res.body.recipe.ingredients).toEqual([
      { id: 12, name: "buckwheat flour", quantity: 200, unit: "g" },
    ]);
  });

  it("returns 404 when the recipe does not exist", async () => {
    vi.mocked(updateRecipe).mockRejectedValue(recordNotFound());

    const res = await request(app).put("/recipes/999").send(validBody);

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe("Recipe not found");
  });
});

describe("DELETE /recipes/:id", () => {
  it("returns 204 without a body", async () => {
    vi.mocked(deleteRecipe).mockResolvedValue(undefined);

    const res = await request(app).delete("/recipes/1");

    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
    expect(deleteRecipe).toHaveBeenCalledWith(1);
  });

  it("returns 404 when the recipe does not exist", async () => {
    vi.mocked(deleteRecipe).mockRejectedValue(recordNotFound());

    const res = await request(app).delete("/recipes/999");

    expect(res.status).toBe(404);
  });
});
