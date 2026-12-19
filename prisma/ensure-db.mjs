import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "./seed.mjs";

const prisma = new PrismaClient();

async function ensureSeeded() {
  const count = await prisma.organization.count();
  if (count === 0) {
    console.log("📦 Bo'sh baza aniqlandi (CI/Netlify) — demo ma'lumotlar avtomatik yuklanmoqda...");
    await seedDatabase();
  } else {
    console.log("✓ Demo ma'lumotlar bazada mavjud.");
  }
}

ensureSeeded()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
