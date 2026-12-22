import { HttpError } from "../api/errors/HttpError";
import { toFetchError } from "./fetchError";

export type Ingredient = {
  id: number;
  name: string;
  quantity: number | null;
  unit: string | null;
};

// A recipe as the recipe-service sends it (in JSON, dates arrive as text)
export type Recipe = {
  id: number;
  title: string;
  description: string | null;
  instructions: string;
  prepTimeMinutes: number;
  servings: number;
  createdAt: string;
  updatedAt: string;
  ingredients: Ingredient[];
};

// GET /recipes/:id on the recipe-serve: the full recipe, or null
export async function fetchRecipe(recipeId: number): Promise<Recipe | null> {
  const recipeServiceUrl =
    process.env.RECIPE_SERVICE_URL || "http://localhost:3001";
  const url = `${recipeServiceUrl}/recipes/${recipeId}`;

  let response: Response;

  try {
    response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch (error) {
    throw toFetchError(error, "Recipe service");
  }

  if (response.status === 404) {
    return null;
  }

  if (response.status !== 200) {
    throw new HttpError(502, "Recipe service unavailable");
  }

  const body = await response.json();

  return body.recipe;
}

// Asks the recipe-service if a recipe exists
// Recipes live in another database, so no foreign key can check this for us
export async function recipeExists(recipeId: number): Promise<boolean> {
  const recipeServiceUrl =
    process.env.RECIPE_SERVICE_URL || "http://localhost:3001";
  const url = `${recipeServiceUrl}/recipes/${recipeId}`;

  let response: Response;

  try {
    response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch (error) {
    throw toFetchError(error, "Recipe service");
  }

  if (response.ok) {
    return true;
  }

  if (response.status === 404) {
    return false;
  }

  throw new HttpError(502, "Recipe service unavailable");
}
