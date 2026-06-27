import { PrismaClient } from "@prisma/client";
import { ACHIEVEMENTS } from "../lib/achievements";

const prisma = new PrismaClient();

async function main() {
  for (const achievement of ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { key: achievement.key },
      update: achievement,
      create: achievement
    });
  }

  console.log("Seed complete. Achievements are ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
