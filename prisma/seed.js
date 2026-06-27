const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const achievements = [
  ["first_prediction", "Первый прогноз", "Участник сделал первый прогноз.", "Sparkles"],
  ["first_win", "Первый выигрыш", "Первый выигрыш в событии.", "Trophy"],
  ["oracle", "Оракул", "Точность выше 70% при минимум 10 прогнозах.", "Eye"],
  ["streak_3", "Серия 3", "Три выигранных события подряд.", "Flame"],
  ["streak_5", "Серия 5", "Пять выигранных событий подряд.", "Zap"],
  ["contrarian", "Контрарщик", "Победа на варианте, выбранном меньшинством.", "Shuffle"],
  ["big_stake", "Крупная ставка", "Ставка больше 50% баланса на одно событие.", "Gem"],
  ["comeback", "Возвращение", "Подъём с баланса ниже 100 FC выше 1 000 FC.", "Rocket"],
  ["room_leader", "Лидер комнаты", "Первое место в рейтинге комнаты.", "Crown"],
  ["legend", "Легенда", "20 выигранных событий.", "Medal"]
].map(([key, name, description, icon]) => ({ key, name, description, icon }));

async function main() {
  for (const achievement of achievements) {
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
