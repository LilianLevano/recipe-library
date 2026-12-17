import { prisma } from "./prisma";

// Runs the simplest possible query: it throws if the DB is unreachable
export async function pingDatabase(): Promise<void> {
  // $queryRaw = tagged template, gebruikt om SQL injection te vermijden
  await prisma.$queryRaw`SELECT 1`;
}
