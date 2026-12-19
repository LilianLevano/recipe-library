import { Prisma, type Favorite } from "../generated/prisma/client";
import { HttpError } from "../api/errors/HttpError";
import {
  createFavorite,
  deleteFavorite,
  findFavorite,
  findFavoritesByUser,
} from "../data/favoriteRepository";
import { recipeExists } from "../data/recipeClient";

const ALREADY_FAVORITE = "Recipe is already in your favorites";

export type FavoriteDto = {
  recipeId: number;
  createdAt: Date;
};

export function toFavoriteDto(favorite: Favorite): FavoriteDto {
  return {
    recipeId: favorite.recipeId,
    createdAt: favorite.createdAt,
  };
}

// GET /api/favorites
export async function getMyFavorites(userId: number): Promise<FavoriteDto[]> {
  const favorites = await findFavoritesByUser(userId);

  return favorites.map((favorite) => toFavoriteDto(favorite));
}

// POST /api/favorites
export async function addFavorite(
  userId: number,
  recipeId: number,
): Promise<FavoriteDto> {
  if (!(await recipeExists(recipeId))) {
    throw new HttpError(404, "Recipe not found");
  }

  if ((await findFavorite(userId, recipeId)) !== null) {
    throw new HttpError(409, ALREADY_FAVORITE);
  }

  try {
    const favorite = await createFavorite(userId, recipeId);
    return toFavoriteDto(favorite);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new HttpError(409, ALREADY_FAVORITE);
    }
    // Anything else is unexpected: let the errorHandler turn it into a 500
    throw err;
  }
}

// DELETE /api/favorites/:recipeId
export async function removeFavorite(
  userId: number,
  recipeId: number,
): Promise<void> {
  if ((await findFavorite(userId, recipeId)) === null) {
    throw new HttpError(404, "Favorite not found");
  }

  await deleteFavorite(userId, recipeId);
}
