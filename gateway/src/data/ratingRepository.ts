import { type Rating } from "../generated/prisma/client";
import { prisma } from "./prisma";

export type RatingStats = {
  average: number | null;
  count: number;
};

export async function upsertRating(
  userId: number,
  recipeId: number,
  score: number,
): Promise<Rating> {
  const rating = await prisma.rating.upsert({
    where: { userId_recipeId: { userId, recipeId } },
    create: { userId, recipeId, score },
    update: { score },
  });

  return rating;
}

export async function getRatingStats(recipeId: number): Promise<RatingStats> {
  const result = await prisma.rating.aggregate({
    where: { recipeId },
    _avg: { score: true },
    _count: { score: true },
  });

  return {
    average: result._avg.score,
    count: result._count.score,
  };
}
