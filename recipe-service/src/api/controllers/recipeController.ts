import type { Request, Response } from "express";
import {
  addRecipe,
  editRecipe,
  getRecipe,
  listRecipes,
  removeRecipe,
} from "../../business/recipeService";

// GET /recipes?search
export async function getRecipes(_req: Request, res: Response) {
  const search = res.locals.query.search;

  const recipes = await listRecipes(search);
  return res.status(200).json({ recipes });
}

// GET /recipes/:id
export async function getRecipeById(req: Request, res: Response) {
  const id = Number(req.params.id);

  const recipe = await getRecipe(id);
  return res.status(200).json({ recipe });
}

// POST /recipes
export async function postRecipe(req: Request, res: Response) {
  const recipe = await addRecipe(req.body);
  return res.status(201).json({ recipe });
}

// PUT /recipes/:id
export async function putRecipe(req: Request, res: Response) {
  const id = Number(req.params.id);

  const recipe = await editRecipe(id, req.body);
  return res.status(200).json({ recipe });
}

// DELETE /recipes/:id
export async function deleteRecipeById(req: Request, res: Response) {
  const id = Number(req.params.id);
  await removeRecipe(id);
  return res.status(204).send();
}
