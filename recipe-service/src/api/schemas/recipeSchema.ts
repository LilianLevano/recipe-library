import { z } from "zod";

// One ingredient inside a recipe
export const ingredientSchema = z.object({
  name: z.string().trim().min(1, "Ingredient name is required"),
  // nullable = may be null, optional = may be missing
  quantity: z.number().positive().nullable().optional(),
  unit: z.string().trim().nullable().optional(),
});

// The body of POST /recipes and PUT /recipes/:id
export const recipeSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().nullable().optional(),
  instructions: z.string().trim().min(1, "Instructions are required"),
  prepTimeMinutes: z.number().int().positive(),
  servings: z.number().int().positive(),
  ingredients: z
    .array(ingredientSchema)
    .min(1, "A recipe needs at least one ingredient"),
});

// The :id in /recipes/:id (always text in a URL, so we convert it to a number)
export const idParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// The ?search=... in GET /recipes
export const searchQuerySchema = z.object({
  search: z.string().trim().optional(),
});

// TypeScript types made from the schemas
export type RecipeBody = z.infer<typeof recipeSchema>;
export type IdParams = z.infer<typeof idParamsSchema>;
export type SearchQuery = z.infer<typeof searchQuerySchema>;
