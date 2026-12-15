import { hash } from "bcryptjs";
import { prisma } from "./data/prisma";

async function main() {
  if ((await prisma.recipe.count()) > 0) {
    console.log("Recipes already seeded, skipping");
    return;
  }

  await prisma.recipe.create({
    data: {
      title: "Spaghetti bolognese",
      description: "Classic Italian pasta with meat sauce",
      instructions:
        "Brown the meat, add tomato sauce, simmer 30 min, serve with pasta.",
      prepTimeMinutes: 45,
      servings: 4,
      ingredients: {
        create: [
          { name: "spaghetti", quantity: 400, unit: "g" },
          { name: "minced beef", quantity: 500, unit: "g" },
          { name: "tomato sauce", quantity: 700, unit: "ml" },
          { name: "salt" },
        ],
      },
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
