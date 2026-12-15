import { prisma } from "./prisma";

async function main() {
  console.log("recipes:", await prisma.recipe.count());
  await prisma.$disconnect();
}

main();
