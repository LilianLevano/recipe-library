import { HttpError } from "../api/errors/HttpError";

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
    console.error(error);
    throw new HttpError(502, "Recipe service unavailable");
  }

  if (response.ok) {
    return true;
  }

  if (response.status === 404) {
    return false;
  }

  throw new HttpError(502, "Recipe service unavailable");
}
