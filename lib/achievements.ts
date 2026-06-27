import type { PrismaClient } from "@prisma/client";

export const ACHIEVEMENTS = [
  {
    key: "first_prediction",
    name: "Первый прогноз",
    description: "Участник сделал первый прогноз.",
    icon: "Sparkles"
  },
  {
    key: "first_win",
    name: "Первый выигрыш",
    description: "Первый выигрыш в событии.",
    icon: "Trophy"
  },
  {
    key: "oracle",
    name: "Оракул",
    description: "Точность выше 70% при минимум 10 прогнозах.",
    icon: "Eye"
  },
  {
    key: "streak_3",
    name: "Серия 3",
    description: "Три выигранных события подряд.",
    icon: "Flame"
  },
  {
    key: "streak_5",
    name: "Серия 5",
    description: "Пять выигранных событий подряд.",
    icon: "Zap"
  },
  {
    key: "contrarian",
    name: "Контрарщик",
    description: "Победа на варианте, выбранном меньшинством.",
    icon: "Shuffle"
  },
  {
    key: "big_stake",
    name: "Крупная ставка",
    description: "Ставка больше 50% баланса на одно событие.",
    icon: "Gem"
  },
  {
    key: "comeback",
    name: "Возвращение",
    description: "Подъём с баланса ниже 100 FC выше 1 000 FC.",
    icon: "Rocket"
  },
  {
    key: "room_leader",
    name: "Лидер комнаты",
    description: "Первое место в рейтинге комнаты.",
    icon: "Crown"
  },
  {
    key: "legend",
    name: "Легенда",
    description: "20 выигранных событий.",
    icon: "Medal"
  }
];

type Tx = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export async function ensureAchievements(db: Tx) {
  for (const achievement of ACHIEVEMENTS) {
    await db.achievement.upsert({
      where: { key: achievement.key },
      update: achievement,
      create: achievement
    });
  }
}

export async function unlockAchievement(db: Tx, roomMemberId: string, key: string) {
  const achievement = await db.achievement.findUnique({ where: { key } });
  if (!achievement) return;
  await db.memberAchievement.upsert({
    where: {
      roomMemberId_achievementId: {
        roomMemberId,
        achievementId: achievement.id
      }
    },
    update: {},
    create: {
      roomMemberId,
      achievementId: achievement.id
    }
  });
}

export async function evaluateMemberAchievements(
  db: Tx,
  member: {
    id: string;
    predictionsCount: number;
    winsCount: number;
    currentWinStreak: number;
    accuracy: number;
  },
  options?: {
    firstPrediction?: boolean;
    wasWinner?: boolean;
    contrarian?: boolean;
    bigStake?: boolean;
    comeback?: boolean;
  }
) {
  if (options?.firstPrediction || member.predictionsCount >= 1) {
    await unlockAchievement(db, member.id, "first_prediction");
  }
  if (options?.wasWinner || member.winsCount >= 1) {
    await unlockAchievement(db, member.id, "first_win");
  }
  if (member.predictionsCount >= 10 && member.accuracy > 70) {
    await unlockAchievement(db, member.id, "oracle");
  }
  if (member.currentWinStreak >= 3) {
    await unlockAchievement(db, member.id, "streak_3");
  }
  if (member.currentWinStreak >= 5) {
    await unlockAchievement(db, member.id, "streak_5");
  }
  if (options?.contrarian) {
    await unlockAchievement(db, member.id, "contrarian");
  }
  if (options?.bigStake) {
    await unlockAchievement(db, member.id, "big_stake");
  }
  if (options?.comeback) {
    await unlockAchievement(db, member.id, "comeback");
  }
  if (member.winsCount >= 20) {
    await unlockAchievement(db, member.id, "legend");
  }
}

export async function awardRoomLeader(db: Tx, roomId: string) {
  const leader = await db.roomMember.findFirst({
    where: { roomId },
    orderBy: [{ balance: "desc" }, { winsCount: "desc" }]
  });
  if (leader) {
    await unlockAchievement(db, leader.id, "room_leader");
  }
}
