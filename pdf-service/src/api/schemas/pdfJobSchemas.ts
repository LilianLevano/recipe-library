import { z } from "zod";

// One ingredient, like in the recipe-service.
// default(null): a missing quantity or unit becomes null, so the business layer
// always gets number | null and string | null (never undefined)
const ingredientSchema = z.object({
  name: z.string().trim().min(1, "Ingredient name is required"),
  quantity: z.number().positive().nullable().default(null),
  unit: z.string().trim().nullable().default(null),
});

// Everything the PDF needs about one recipe: the client sends it, we do not look it up
const recipeSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Title must be at most 200 characters"),
  servings: z.number().int().positive().optional(),
  prepTimeMinutes: z.number().int().positive().optional(),
  instructions: z.string().trim().optional(),
  ingredients: z
    .array(ingredientSchema)
    .min(1, "A recipe needs at least one ingredient"),
});

// The body of POST /jobs
export const createPdfJobSchema = z.object({
  type: z.enum(["recipe", "shoppingList"]),
  recipes: z
    .array(recipeSchema)
    .min(1, "At least one recipe is required")
    .max(10, "At most 10 recipes per job"),
});

// The :id in /jobs/:id: a UUID, so "abc" is a 400 before we touch the database
export const jobIdParamsSchema = z.object({
  id: z.uuid(),
});
