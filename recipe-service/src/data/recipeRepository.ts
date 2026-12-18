import { type Ingredient, type Recipe } from "../generated/prisma/client";
import { prisma } from "./prisma";

// A recipe with its list of ingredients
export type RecipeWithIngredients = Recipe & { ingredients: Ingredient[] };

// One ingredient as we receive it (Prisma adds the id and recipeId itself)
export type IngredientInput = {
  name: string;
  quantity?: number | null;
  unit?: string | null;
};

// What create and update receive: a flat ingredients array
export type RecipeInput = {
  title: string;
  description?: string | null;
  instructions: string;
  prepTimeMinutes: number;
  servings: number;
  ingredients: IngredientInput[];
};

// All recipes sorted by title; only those whose title contains 'search' when given
export async function findRecipes(
  search?: string,
): Promise<RecipeWithIngredients[]> {
  const recipes = await prisma.recipe.findMany({
    where: search
      ? { title: { contains: search, mode: "insensitive" } }
      : undefined,
    include: { ingredients: { orderBy: { id: "asc" } } },
    orderBy: { title: "asc" },
  });

  return recipes;
}

// One recipe with its ingredients, or null when the id does not exist
export async function findRecipeById(
  id: number,
): Promise<RecipeWithIngredients | null> {
  return await prisma.recipe.findUnique({
    where: { id },
    include: { ingredients: { orderBy: { id: "asc" } } },
  });
}

// Inserts the recipe and all its ingredients in one nested write
export async function createRecipe(
  data: RecipeInput,
): Promise<RecipeWithIngredients> {
  const { ingredients, ...fields } = data;

  const recipe = await prisma.recipe.create({
    data: {
      ...fields,
      ingredients: { create: ingredients },
    },
    include: { ingredients: { orderBy: { id: "asc" } } },
  });

  return recipe;
}

// Updates the fields and replaced all ingredients in a single update (one transaction)
// Throw Prisma error P2025 when no recipe has this id
export async function updateRecipe(
  id: number,
  data: RecipeInput,
): Promise<RecipeWithIngredients> {
  const { ingredients, ...fields } = data;

  const recipe = await prisma.recipe.update({
    where: { id },
    data: {
      ...fields,
      ingredients: { deleteMany: {}, create: ingredients },
    },
    include: { ingredients: { orderBy: { id: "asc" } } },
  });

  return recipe;
}

// Deletes the recipe; its ingredients are removed by the DB
export async function deleteRecipe(id: number): Promise<void> {
  await prisma.recipe.delete({ where: { id } });
}
