import { hash } from "bcryptjs";
import { prisma } from "./data/prisma";

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@recipes.local";
  const password = process.env.ADMIN_PASSWORD ?? "Admin123!";

  // upsert = create if missing, otherwise leave it as is (safe to run again)
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash: await hash(password, 10), role: "admin" },
  });
  console.log(`Admin ready: ${admin.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
