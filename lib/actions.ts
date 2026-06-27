"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, getOrCreateUser, hashPassword, isAdminRole, requireRoomMember, verifyPassword } from "@/lib/auth";
import { awardRoomLeader, ensureAchievements, evaluateMemberAchievements } from "@/lib/achievements";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";

function value(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

function intValue(formData: FormData, key: string, fallback = 0) {
  const parsed = Number.parseInt(value(formData, key), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function success(path: string, message: string): never {
  redirect(`${path}?success=${encodeURIComponent(message)}`);
}

async function uniqueRoomSlug(name: string) {
  const base = slugify(name);
  let slug = base;
  let index = 2;
  while (await prisma.room.findUnique({ where: { slug } })) {
    slug = `${base}-${index}`;
    index += 1;
  }
  return slug;
}

export async function createRoomAction(formData: FormData) {
  const roomName = value(formData, "roomName");
  const seasonName = value(formData, "seasonName") || roomName;
  const password = value(formData, "password");
  const ownerName = value(formData, "ownerName");
  const ownerEmail = value(formData, "ownerEmail");
  const path = "/rooms/new";

  if (!roomName || !password || !ownerName || !ownerEmail) {
    fail(path, "Заполните название комнаты, имя, email и пароль.");
  }
  if (password.length < 4) {
    fail(path, "Пароль комнаты должен быть не короче 4 символов.");
  }

  const user = await getOrCreateUser(ownerName, ownerEmail);
  const slug = await uniqueRoomSlug(roomName);
  const passwordHash = await hashPassword(password);
  const inviteCode = crypto.randomUUID().slice(0, 12);

  await prisma.$transaction(async (tx) => {
    await ensureAchievements(tx);
    const room = await tx.room.create({
      data: {
        name: roomName,
        slug,
        passwordHash,
        ownerId: user.id,
        inviteCode,
        currentSeasonName: seasonName,
        seasons: {
          create: {
            name: seasonName,
            isActive: true
          }
        }
      }
    });
    await tx.roomMember.create({
      data: {
        roomId: room.id,
        userId: user.id,
        role: "owner",
        balance: 1000
      }
    });
  });

  redirect(`/rooms/${slug}?success=${encodeURIComponent("Комната создана. Ссылка-приглашение готова.")}`);
}

export async function joinRoomAction(slug: string, formData: FormData) {
  const name = value(formData, "name");
  const email = value(formData, "email");
  const password = value(formData, "password");
  const path = `/rooms/${slug}/join`;

  if (!name || !email || !password) {
    fail(path, "Заполните имя, email и пароль комнаты.");
  }

  const room = await prisma.room.findUnique({ where: { slug } });
  if (!room) fail(path, "Комната не найдена.");

  const isValid = await verifyPassword(password, room.passwordHash);
  if (!isValid) fail(path, "Неверный пароль комнаты.");

  const user = await getOrCreateUser(name, email);
  await prisma.roomMember.upsert({
    where: {
      roomId_userId: {
        roomId: room.id,
        userId: user.id
      }
    },
    update: {},
    create: {
      roomId: room.id,
      userId: user.id,
      role: room.ownerId === user.id ? "owner" : "member",
      balance: 1000
    }
  });

  redirect(`/rooms/${slug}?success=${encodeURIComponent("Вы вошли в комнату.")}`);
}

export async function createEventAction(slug: string, formData: FormData) {
  const member = await requireRoomMember(slug);
  const path = `/rooms/${slug}/events/new`;
  if (!member) fail(`/rooms/${slug}/join`, "Сначала войдите в комнату.");
  if (!isAdminRole(member.role)) fail(`/rooms/${slug}`, "Создавать события может только админ комнаты.");

  const title = value(formData, "title");
  const description = value(formData, "description");
  const rules = value(formData, "rules");
  const rawOptions = value(formData, "options")
    .split(/\r?\n|,/)
    .map((option) => option.trim())
    .filter(Boolean);
  const options = Array.from(new Set(rawOptions));
  const predictionDeadline = new Date(value(formData, "predictionDeadline"));
  const resolutionDate = new Date(value(formData, "resolutionDate"));
  const minStake = intValue(formData, "minStake");
  const maxStake = intValue(formData, "maxStake");
  const useJackpot = formData.get("useJackpot") === "on";

  if (!title) fail(path, "Укажите вопрос события.");
  if (options.length < 2) fail(path, "Добавьте минимум два варианта ответа.");
  if (minStake < 1) fail(path, "Минимальная ставка должна быть не меньше 1 FC.");
  if (maxStake < minStake) fail(path, "Максимальная ставка не может быть меньше минимальной.");
  if (Number.isNaN(predictionDeadline.getTime()) || predictionDeadline <= new Date()) {
    fail(path, "Дедлайн прогнозов должен быть в будущем.");
  }
  if (Number.isNaN(resolutionDate.getTime()) || resolutionDate < predictionDeadline) {
    fail(path, "Дата проверки должна быть не раньше дедлайна.");
  }

  const room = await prisma.room.findUniqueOrThrow({ where: { slug } });
  if (useJackpot) {
    if (room.jackpotBalance <= 0) {
      fail(path, "Джекпот комнаты пуст.");
    }
    const activeJackpotEvent = await prisma.event.findFirst({
      where: {
        roomId: room.id,
        useJackpot: true,
        status: { in: ["open", "locked"] }
      }
    });
    if (activeJackpotEvent) {
      fail(path, "Джекпот уже подключён к другому активному событию. Сначала завершите его.");
    }
  }
  const event = await prisma.event.create({
    data: {
      roomId: room.id,
      creatorId: member.userId,
      title,
      description,
      rules,
      options,
      predictionDeadline,
      resolutionDate,
      minStake,
      maxStake,
      useJackpot,
      jackpotAmountUsed: useJackpot ? room.jackpotBalance : 0,
      status: "open"
    }
  });

  revalidatePath(`/rooms/${slug}`);
  redirect(`/rooms/${slug}/events/${event.id}?success=${encodeURIComponent("Событие создано и открыто для прогнозов.")}`);
}

export async function submitPredictionAction(slug: string, eventId: string, formData: FormData) {
  const path = `/rooms/${slug}/events/${eventId}`;
  const member = await requireRoomMember(slug);
  if (!member) fail(`/rooms/${slug}/join`, "Сначала войдите в комнату.");

  const selectedOption = value(formData, "selectedOption");
  const stake = intValue(formData, "stake");

  await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: eventId },
      include: { predictions: true }
    });
    if (!event || event.roomId !== member.roomId) {
      throw new Error("Событие не найдено.");
    }
    const options = event.options as string[];
    if (event.status !== "open") {
      throw new Error("Прогнозы по этому событию уже закрыты.");
    }
    if (event.predictionDeadline <= new Date()) {
      await tx.event.update({ where: { id: event.id }, data: { status: "locked" } });
      throw new Error("Дедлайн прошёл. Новые прогнозы закрыты.");
    }
    if (!options.includes(selectedOption)) {
      throw new Error("Выберите вариант из списка.");
    }
    if (stake < event.minStake) {
      throw new Error(`Ставка меньше минимума ${event.minStake} FC.`);
    }
    if (stake > event.maxStake) {
      throw new Error(`Ставка больше максимума ${event.maxStake} FC.`);
    }
    const freshMember = await tx.roomMember.findUniqueOrThrow({ where: { id: member.id } });
    if (stake > freshMember.balance) {
      throw new Error("Нельзя поставить больше текущего баланса.");
    }
    const existing = await tx.prediction.findUnique({
      where: {
        eventId_roomMemberId: {
          eventId: event.id,
          roomMemberId: freshMember.id
        }
      }
    });
    if (existing) {
      throw new Error("Вы уже сделали прогноз в этом событии.");
    }

    const wasFirstPrediction = freshMember.predictionsCount === 0;
    const bigStake = stake > freshMember.balance / 2;
    const updatedMember = await tx.roomMember.update({
      where: { id: freshMember.id },
      data: {
        balance: { decrement: stake },
        predictionsCount: { increment: 1 }
      }
    });
    await tx.prediction.create({
      data: {
        eventId: event.id,
        userId: freshMember.userId,
        roomMemberId: freshMember.id,
        selectedOption,
        stake
      }
    });
    await tx.event.update({
      where: { id: event.id },
      data: {
        totalPool: { increment: stake }
      }
    });
    await evaluateMemberAchievements(tx, updatedMember, {
      firstPrediction: wasFirstPrediction,
      bigStake
    });
  }).catch((error: Error) => {
    fail(path, error.message);
  });

  revalidatePath(path);
  success(path, "Прогноз принят. Ставка списана с баланса и добавлена в банк события.");
}

export async function lockEventAction(slug: string, eventId: string) {
  const member = await requireRoomMember(slug);
  const path = `/rooms/${slug}/events/${eventId}`;
  if (!member || !isAdminRole(member.role)) fail(path, "Закрывать прогнозы может только админ.");

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.roomId !== member.roomId) fail(path, "Событие не найдено.");
  if (event.status !== "open") fail(path, "Закрыть можно только открытое событие.");

  await prisma.event.update({ where: { id: eventId }, data: { status: "locked" } });
  revalidatePath(path);
  success(path, "Прогнозы закрыты.");
}

export async function cancelEventAction(slug: string, eventId: string) {
  const member = await requireRoomMember(slug);
  const path = `/rooms/${slug}/events/${eventId}`;
  if (!member || !isAdminRole(member.role)) fail(path, "Отменять событие может только админ.");

  await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: eventId },
      include: { predictions: true }
    });
    if (!event || event.roomId !== member.roomId) throw new Error("Событие не найдено.");
    if (event.status === "resolved") throw new Error("Завершённое событие нельзя отменить.");
    if (event.status === "cancelled") throw new Error("Событие уже отменено.");

    for (const prediction of event.predictions) {
      await tx.roomMember.update({
        where: { id: prediction.roomMemberId },
        data: { balance: { increment: prediction.stake } }
      });
      await tx.prediction.update({
        where: { id: prediction.id },
        data: { payout: prediction.stake, profit: 0, isWinner: null }
      });
    }
    await tx.event.update({
      where: { id: event.id },
      data: {
        status: "cancelled",
        totalPool: 0,
        winningPool: 0,
        losingPool: 0
      }
    });
  }).catch((error: Error) => fail(path, error.message));

  revalidatePath(path);
  success(path, "Событие отменено, ставки возвращены участникам.");
}

export async function deleteEventAction(slug: string, eventId: string) {
  const member = await requireRoomMember(slug);
  const path = `/rooms/${slug}/events/${eventId}`;
  if (!member || !isAdminRole(member.role)) fail(path, "Удалять события может только админ комнаты.");

  await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: eventId },
      include: { predictions: true }
    });
    if (!event || event.roomId !== member.roomId) throw new Error("Событие не найдено.");

    if (event.status !== "resolved" && event.status !== "cancelled") {
      for (const prediction of event.predictions) {
        await tx.roomMember.update({
          where: { id: prediction.roomMemberId },
          data: { balance: { increment: prediction.stake } }
        });
      }
    }

    await tx.event.delete({ where: { id: event.id } });
  }).catch((error: Error) => fail(path, error.message));

  revalidatePath(`/rooms/${slug}`);
  redirect(`/rooms/${slug}?success=${encodeURIComponent("Событие удалено.")}`);
}

export async function deleteRoomAction(slug: string) {
  const member = await requireRoomMember(slug);
  const path = `/rooms/${slug}`;
  if (!member || !isAdminRole(member.role)) fail(path, "Удалять комнату может только админ комнаты.");

  await prisma.room.delete({ where: { id: member.roomId } });
  revalidatePath("/rooms");
  redirect(`/rooms?success=${encodeURIComponent("Комната удалена.")}`);
}

export async function resolveEventAction(slug: string, eventId: string, formData: FormData) {
  const member = await requireRoomMember(slug);
  const path = `/rooms/${slug}/events/${eventId}`;
  if (!member || !isAdminRole(member.role)) fail(path, "Рассчитывать событие может только админ.");
  const correctOption = value(formData, "correctOption");

  await prisma.$transaction(async (tx) => {
    await ensureAchievements(tx);
    const event = await tx.event.findUnique({
      where: { id: eventId },
      include: {
        predictions: {
          include: { roomMember: true }
        }
      }
    });
    if (!event || event.roomId !== member.roomId) throw new Error("Событие не найдено.");
    if (event.status === "resolved") throw new Error("Событие уже рассчитано.");
    if (event.status === "cancelled") throw new Error("Отменённое событие нельзя рассчитать.");
    if (event.status === "open" && event.predictionDeadline > new Date()) {
      throw new Error("Нельзя рассчитать открытое событие до дедлайна. Сначала закройте прогнозы вручную или дождитесь дедлайна.");
    }
    const options = event.options as string[];
    if (!options.includes(correctOption)) throw new Error("Выберите корректный результат.");
    if (event.totalPool <= 0 || event.predictions.length === 0) throw new Error("Расчёт невозможен: банк события пуст.");

    const jackpotUsed = event.useJackpot ? event.jackpotAmountUsed : 0;
    const totalPool = event.totalPool + jackpotUsed;
    const winners = event.predictions.filter((prediction) => prediction.selectedOption === correctOption);
    const winningPool = winners.reduce((sum, prediction) => sum + prediction.stake, 0);
    const losingPool = event.predictions.reduce(
      (sum, prediction) => sum + (prediction.selectedOption === correctOption ? 0 : prediction.stake),
      0
    );

    if (winners.length === 0) {
      if (event.useJackpot) {
        await tx.room.update({
          where: { id: event.roomId },
          data: { jackpotBalance: totalPool }
        });
      } else {
        await tx.room.update({
          where: { id: event.roomId },
          data: { jackpotBalance: { increment: event.totalPool } }
        });
      }
      await tx.event.update({
        where: { id: event.id },
        data: {
          status: "resolved",
          correctOption,
          winningPool: 0,
          losingPool: event.totalPool
        }
      });
      for (const prediction of event.predictions) {
        const oldMember = prediction.roomMember;
        const losses = oldMember.lossesCount + 1;
        const wins = oldMember.winsCount;
        const updated = await tx.roomMember.update({
          where: { id: oldMember.id },
          data: {
            lossesCount: { increment: 1 },
            currentWinStreak: 0,
            accuracy: wins + losses > 0 ? (wins / (wins + losses)) * 100 : 0,
            totalLost: { increment: prediction.stake }
          }
        });
        await tx.prediction.update({
          where: { id: prediction.id },
          data: {
            isWinner: false,
            payout: 0,
            profit: -prediction.stake
          }
        });
        await evaluateMemberAchievements(tx, updated);
      }
      await awardRoomLeader(tx, event.roomId);
      return;
    }

    let paid = 0;
    const payouts = winners.map((winner, index) => {
      if (index === winners.length - 1) {
        return totalPool - paid;
      }
      const payout = Math.floor((winner.stake / winningPool) * totalPool);
      paid += payout;
      return payout;
    });
    const countByOption = new Map<string, number>();
    for (const prediction of event.predictions) {
      countByOption.set(prediction.selectedOption, (countByOption.get(prediction.selectedOption) || 0) + 1);
    }
    const counts = [...countByOption.values()];
    const winnerCount = countByOption.get(correctOption) || 0;
    const contrarianWin = winnerCount === Math.min(...counts) && winnerCount < Math.max(...counts);

    const payoutByPrediction = new Map<string, number>();
    winners.forEach((winner, index) => payoutByPrediction.set(winner.id, payouts[index]));

    for (const prediction of event.predictions) {
      const oldMember = prediction.roomMember;
      const isWinner = prediction.selectedOption === correctOption;
      const payout = payoutByPrediction.get(prediction.id) || 0;
      const profit = isWinner ? payout - prediction.stake : -prediction.stake;
      const wins = oldMember.winsCount + (isWinner ? 1 : 0);
      const losses = oldMember.lossesCount + (isWinner ? 0 : 1);
      const currentWinStreak = isWinner ? oldMember.currentWinStreak + 1 : 0;
      const nextBalance = oldMember.balance + payout;
      const updated = await tx.roomMember.update({
        where: { id: oldMember.id },
        data: {
          balance: { increment: payout },
          winsCount: isWinner ? { increment: 1 } : undefined,
          lossesCount: isWinner ? undefined : { increment: 1 },
          currentWinStreak,
          bestWinStreak: Math.max(oldMember.bestWinStreak, currentWinStreak),
          accuracy: wins + losses > 0 ? (wins / (wins + losses)) * 100 : 0,
          totalEarned: isWinner ? { increment: Math.max(0, profit) } : undefined,
          totalLost: isWinner ? undefined : { increment: prediction.stake }
        }
      });
      await tx.prediction.update({
        where: { id: prediction.id },
        data: {
          isWinner,
          payout,
          profit
        }
      });
      await evaluateMemberAchievements(tx, updated, {
        wasWinner: isWinner,
        contrarian: isWinner && contrarianWin,
        comeback: oldMember.balance < 100 && nextBalance > 1000
      });
    }

    await tx.event.update({
      where: { id: event.id },
      data: {
        status: "resolved",
        correctOption,
        winningPool,
        losingPool
      }
    });
    if (event.useJackpot) {
      await tx.room.update({
        where: { id: event.roomId },
        data: { jackpotBalance: 0 }
      });
    }
    await awardRoomLeader(tx, event.roomId);
  }).catch((error: Error) => fail(path, error.message));

  revalidatePath(path);
  revalidatePath(`/rooms/${slug}`);
  success(path, "Событие рассчитано. Выплаты и ачивки обновлены.");
}

export async function dailyBonusAction(slug: string) {
  const member = await requireRoomMember(slug);
  const path = `/rooms/${slug}`;
  if (!member) fail(`/rooms/${slug}/join`, "Сначала войдите в комнату.");

  const now = new Date();
  if (member.lastDailyBonusAt && now.getTime() - member.lastDailyBonusAt.getTime() < 24 * 60 * 60 * 1000) {
    fail(path, "Ежедневный бонус доступен раз в 24 часа.");
  }

  await prisma.roomMember.update({
    where: { id: member.id },
    data: {
      balance: { increment: 100 },
      lastDailyBonusAt: now
    }
  });
  revalidatePath(path);
  success(path, "Начислено +100 FC ежедневного бонуса.");
}

export async function adminBonusAction(slug: string, memberId: string) {
  const admin = await requireRoomMember(slug);
  const path = `/rooms/${slug}/members/${memberId}`;
  if (!admin || !isAdminRole(admin.role)) fail(path, "Выдавать бонус может только админ комнаты.");

  await prisma.roomMember.update({
    where: { id: memberId, roomId: admin.roomId },
    data: { balance: { increment: 100 } }
  });
  revalidatePath(path);
  success(path, "Участнику начислено +100 FC.");
}
