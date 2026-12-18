import { HttpError } from "../api/errors/HttpError";
import {
  createRecipe,
  deleteRecipe,
  findRecipeById,
  findRecipes,
  updateRecipe,
  type RecipeInput,
  type RecipeWithIngredients,
} from "../data/recipeRepository";
import { Prisma } from "../generated/prisma/client";

const RECIPE_NOT_FOUND = "Recipe not found";

export type PublicIngredient = {
  id: number;
  name: string;
  quantity: number | null;
  unit: string | null;
};

export type PublicRecipe = {
  id: number;
  title: string;
  description: string | null;
  instructions: string;
  prepTimeMinutes: number;
  servings: number;
  createdAt: Date;
  updatedAt: Date;
  ingredients: PublicIngredient[];
};

function toPublicRecipe(recipe: RecipeWithIngredients): PublicRecipe {
  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description,
    instructions: recipe.instructions,
    prepTimeMinutes: recipe.prepTimeMinutes,
    servings: recipe.servings,
    createdAt: recipe.createdAt,
    updatedAt: recipe.updatedAt,
    ingredients: recipe.ingredients.map((ingredient) => {
      return {
        id: ingredient.id,
        name: ingredient.name,
        quantity: ingredient.quantity,
        unit: ingredient.unit,
      };
    }),
  };
}

// GET /recipes?search=
export async function listRecipes(search?: string): Promise<PublicRecipe[]> {
  const recipes = await findRecipes(search);

  return recipes.map((recipe) => toPublicRecipe(recipe));
}

// GET /recipes/:id
export async function getRecipe(id: number): Promise<PublicRecipe> {
  const recipe = await findRecipeById(id);

  if (recipe === null) {
    throw new HttpError(404, RECIPE_NOT_FOUND);
  }

  return toPublicRecipe(recipe);
}

// POST /recipes
export async function addRecipe(data: RecipeInput): Promise<PublicRecipe> {
  const recipe = await createRecipe(data);
  return toPublicRecipe(recipe);
}

// PUT /recipes/:id
export async function editRecipe(
  id: number,
  data: RecipeInput,
): Promise<PublicRecipe> {
  try {
    const recipe = await updateRecipe(id, data);
    return toPublicRecipe(recipe);
  } catch (error) {
    // P2025 = the record to update or delete does not exist
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new HttpError(404, RECIPE_NOT_FOUND);
    }
    throw error;
  }
}

// DELETE /recipes/:id
export async function removeRecipe(id: number): Promise<void> {
  try {
    await deleteRecipe(id);
  } catch (error) {
    // P2025 = the record to update or delete does not exist
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new HttpError(404, RECIPE_NOT_FOUND);
    }
    throw error;
  }
}
