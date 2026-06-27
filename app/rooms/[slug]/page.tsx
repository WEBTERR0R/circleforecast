import { Plus, Trash2, Trophy } from "@/components/Icons";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Countdown } from "@/components/Countdown";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { CopyButton } from "@/components/CopyButton";
import { Notice } from "@/components/Notice";
import { dailyBonusAction, deleteRoomAction } from "@/lib/actions";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { eventStatusLabel, formatDate, formatFC, fullInviteUrl, percent } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function RoomPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const { slug } = await params;
  const query = (await searchParams) || {};
  const room = await prisma.room.findUnique({
    where: { slug },
    include: {
      members: {
        include: {
          user: true,
          achievements: { include: { achievement: true } }
        },
        orderBy: [{ balance: "desc" }, { winsCount: "desc" }]
      },
      events: {
        include: { _count: { select: { predictions: true } } },
        orderBy: { createdAt: "desc" }
      },
      seasons: { where: { isActive: true }, take: 1 }
    }
  });
  if (!room) notFound();

  const user = await getCurrentUser();
  const currentMember = user ? room.members.find((member) => member.userId === user.id) : null;
  if (!currentMember) redirect(`/rooms/${slug}/join`);
  const activeEvents = room.events.filter((event) => event.status === "open" || event.status === "locked");
  const finishedEvents = room.events.filter((event) => event.status === "resolved" || event.status === "cancelled");
  const top = room.members.slice(0, 3);
  const dailyAction = dailyBonusAction.bind(null, slug);
  const deleteRoom = deleteRoomAction.bind(null, slug);
  const inviteUrl = fullInviteUrl(slug);

  return (
    <main className="container-page py-8">
      <Notice error={query.error} success={query.success} />
      <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="panel p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="badge border-mint/30 bg-mint/10 text-mint">Сезон: {room.currentSeasonName}</p>
              <h1 className="mt-4 text-4xl font-black">{room.name}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                Приватная социальная игра для своих. FC — виртуальные монеты без денежной ценности.
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-400">Джекпот комнаты</p>
              <p className="text-3xl font-black text-gold">{formatFC(room.jackpotBalance)}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {isAdminRole(currentMember?.role) && (
              <Link className="btn-primary" href={`/rooms/${slug}/events/new`}>
                <Plus className="size-4" /> Создать событие
              </Link>
            )}
            <Link className="btn-secondary" href={`/rooms/${slug}/leaderboard`}>
              <Trophy className="size-4" /> Рейтинг
            </Link>
            <CopyButton text={inviteUrl} label="Скопировать приглашение" />
            {currentMember && (
              <form action={dailyAction}>
                <button className="btn-secondary" type="submit">
                  Получить ежедневный бонус
                </button>
              </form>
            )}
            {isAdminRole(currentMember?.role) && (
              <form action={deleteRoom}>
                <ConfirmSubmitButton
                  className="btn-danger"
                  message="Удалить комнату полностью? Все участники, события, прогнозы и история комнаты будут удалены."
                >
                  <Trash2 className="size-4" /> Удалить комнату
                </ConfirmSubmitButton>
              </form>
            )}
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="text-xl font-black">Топ-3</h2>
          <div className="mt-4 space-y-3">
            {top.map((member, index) => (
              <Link href={`/rooms/${slug}/members/${member.id}`} className="flex items-center justify-between rounded-lg bg-white/5 p-3" key={member.id}>
                <div>
                  <p className="font-bold">{index + 1}. {member.user.name}</p>
                  <p className="text-xs text-slate-400">{member.winsCount} побед · {percent(member.accuracy)}</p>
                </div>
                <span className="money">{formatFC(member.balance)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="panel p-5">
          <h2 className="text-xl font-black">Участники</h2>
          <div className="mt-4 space-y-3">
            {room.members.map((member) => (
              <Link href={`/rooms/${slug}/members/${member.id}`} className="block rounded-lg border border-white/10 bg-ink/40 p-3 hover:border-mint/40" key={member.id}>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-bold">{member.user.name}</span>
                  <span className="money">{formatFC(member.balance)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {member.winsCount} побед · серия {member.currentWinStreak} · {member.achievements.length} ачивок
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          <EventList title="Активные события" events={activeEvents} slug={slug} />
          <EventList title="Завершённые события" events={finishedEvents} slug={slug} />
        </div>
      </section>
    </main>
  );
}

function EventList({
  title,
  events,
  slug
}: {
  title: string;
  slug: string;
  events: Array<{
    id: string;
    title: string;
    status: string;
    predictionDeadline: Date;
    totalPool: number;
    minStake: number;
    maxStake: number;
    useJackpot: boolean;
    jackpotAmountUsed: number;
    _count: { predictions: number };
  }>;
}) {
  return (
    <section>
      <h2 className="text-2xl font-black">{title}</h2>
      {events.length === 0 ? (
        <div className="panel-soft mt-4 p-6 text-center text-slate-400">Пока пусто.</div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {events.map((event) => (
            <Link href={`/rooms/${slug}/events/${event.id}`} className="panel p-5 transition hover:border-mint/50" key={event.id}>
              <div className="flex items-start justify-between gap-3">
                <span className="badge">{eventStatusLabel(event.status)}</span>
                {event.status === "open" && <Countdown target={event.predictionDeadline} />}
              </div>
              <h3 className="mt-4 text-xl font-black">{event.title}</h3>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="stat">Банк<br /><span className="money">{formatFC(event.totalPool + (event.useJackpot ? event.jackpotAmountUsed : 0))}</span></div>
                <div className="stat">Прогнозы<br /><b>{event._count.predictions}</b></div>
                <div className="stat">Мин.<br /><b>{formatFC(event.minStake)}</b></div>
                <div className="stat">Макс.<br /><b>{formatFC(event.maxStake)}</b></div>
              </div>
              <p className="mt-4 text-xs text-slate-500">Дедлайн: {formatDate(event.predictionDeadline)}</p>
              {event.useJackpot && <p className="mt-2 text-xs font-bold text-gold">Использует джекпот: {formatFC(event.jackpotAmountUsed)}</p>}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
