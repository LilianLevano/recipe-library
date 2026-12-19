import { type Favorite } from "../generated/prisma/client";
import { prisma } from "./prisma";

export async function findFavoritesByUser(userId: number): Promise<Favorite[]> {
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" }, // newest first
  });

  return favorites || [];
}

export async function findFavorite(
  userId: number,
  recipeId: number,
): Promise<Favorite | null> {
  const favorite = await prisma.favorite.findUnique({
    where: { userId_recipeId: { userId, recipeId } },
  });

  return favorite || null;
}

export async function createFavorite(
  userId: number,
  recipeId: number,
): Promise<Favorite> {
  const favorite = await prisma.favorite.create({ data: { userId, recipeId } });

  return favorite;
}

export async function deleteFavorite(
  userId: number,
  recipeId: number,
): Promise<void> {
  await prisma.favorite.delete({
    where: { userId_recipeId: { userId, recipeId } },
  });
}
