import { HttpError } from "../api/errors/HttpError";
import {
  fetchPdfFile,
  fetchPdfJob,
  sendCreatePdfJob,
  type PdfJob,
  type PdfJobType,
  type PdfRecipeInput,
} from "../data/pdfJobClient";
import { fetchRecipe, type Recipe } from "../data/recipeClient";

// What the client sees about a job: no "error", that is a technical message
// (for example "Database is down")
export type PdfJobDto = {
  id: string;
  type: PdfJobType;
  status: "pending" | "done" | "failed";
  createdAt: string;
  finishedAt: string | null;
};

function toPdfJobDto(job: PdfJob): PdfJobDto {
  return {
    id: job.id,
    type: job.type,
    status: job.status,
    createdAt: job.createdAt,
    finishedAt: job.finishedAt,
  };
}

function toPdfRecipeInput(recipe: Recipe): PdfRecipeInput {
  return {
    title: recipe.title,
    servings: recipe.servings,
    prepTimeMinutes: recipe.prepTimeMinutes,
    instructions: recipe.instructions,
    ingredients: recipe.ingredients.map((ingredient) => {
      return {
        name: ingredient.name,
        quantity: ingredient.quantity,
        unit: ingredient.unit,
      };
    }),
  };
}

// POST /api/pdf/jobs
export async function addPdfJob(
  type: PdfJobType,
  recipeIds: number[],
): Promise<PdfJobDto> {
  const recipes: PdfRecipeInput[] = [];

  for (const recipeId of recipeIds) {
    const recipe = await fetchRecipe(recipeId);
    if (recipe === null) {
      throw new HttpError(404, `Recipe ${recipeId} not found`);
    }

    recipes.push(toPdfRecipeInput(recipe));
  }

  const job = await sendCreatePdfJob(type, recipes);

  return toPdfJobDto(job);
}

// GET /api/pdf/jobs/:id
export async function getPdfJob(id: string): Promise<PdfJobDto> {
  const pdfJob = await fetchPdfJob(id);

  return toPdfJobDto(pdfJob);
}

// GET /api/pdf/jobs/:id/pdf
export async function getPdfFile(id: string): Promise<Buffer> {
  const pdf = await fetchPdfFile(id);

  return pdf;
}
