import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AchievementBadge } from "@/components/AchievementBadge";
import { Notice } from "@/components/Notice";
import { adminBonusAction } from "@/lib/actions";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { formatDate, formatFC, percent } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function MemberPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string; memberId: string }>;
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const { slug, memberId } = await params;
  const query = (await searchParams) || {};
  const room = await prisma.room.findUnique({
    where: { slug },
    include: {
      members: {
        include: { user: true },
        orderBy: [{ balance: "desc" }, { winsCount: "desc" }]
      }
    }
  });
  if (!room) notFound();

  const member = await prisma.roomMember.findUnique({
    where: { id: memberId },
    include: {
      user: true,
      achievements: { include: { achievement: true }, orderBy: { unlockedAt: "desc" } },
      predictions: {
        include: { event: true },
        orderBy: { createdAt: "desc" }
      }
    }
  });
  if (!member || member.roomId !== room.id) notFound();

  const user = await getCurrentUser();
  const currentMember = user ? room.members.find((item) => item.userId === user.id) : null;
  if (!currentMember) redirect(`/rooms/${slug}/join`);
  const place = room.members.findIndex((item) => item.id === member.id) + 1;
  const bonusAction = adminBonusAction.bind(null, slug, member.id);

  return (
    <main className="container-page py-8">
      <Notice error={query.error} success={query.success} />
      <Link className="text-sm font-semibold text-mint" href={`/rooms/${slug}`}>
        Назад в комнату
      </Link>
      <section className="panel mt-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="badge">Место #{place}</p>
            <h1 className="mt-4 text-4xl font-black">{member.user.name}</h1>
            <p className="mt-2 text-slate-400">{member.user.email}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-400">Баланс</p>
            <p className="text-4xl font-black text-gold">{formatFC(member.balance)}</p>
          </div>
        </div>
        {isAdminRole(currentMember?.role) && currentMember?.id !== member.id && (
          <form action={bonusAction} className="mt-5">
            <button className="btn-secondary" type="submit">
              Выдать бонус участнику +100 FC
            </button>
          </form>
        )}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="stat">Прогнозов<br /><b>{member.predictionsCount}</b></div>
          <div className="stat">Побед<br /><b>{member.winsCount}</b></div>
          <div className="stat">Поражений<br /><b>{member.lossesCount}</b></div>
          <div className="stat">Точность<br /><b>{percent(member.accuracy)}</b></div>
          <div className="stat">Лучшая серия<br /><b>{member.bestWinStreak}</b></div>
          <div className="stat">Текущая серия<br /><b>{member.currentWinStreak}</b></div>
          <div className="stat">Заработано<br /><span className="money">{formatFC(member.totalEarned)}</span></div>
          <div className="stat">Потеряно<br /><span className="text-coral">{formatFC(member.totalLost)}</span></div>
          <div className="stat">В комнате с<br /><b>{formatDate(member.joinedAt)}</b></div>
        </div>
      </section>

      <section className="panel mt-6 p-6">
        <h2 className="text-2xl font-black">Ачивки</h2>
        {member.achievements.length === 0 ? (
          <p className="mt-4 text-slate-400">Пока нет ачивок.</p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {member.achievements.map(({ achievement }) => (
              <AchievementBadge key={achievement.id} name={achievement.name} icon={achievement.icon} />
            ))}
          </div>
        )}
      </section>

      <section className="panel mt-6 overflow-hidden p-6">
        <h2 className="text-2xl font-black">История прогнозов</h2>
        {member.predictions.length === 0 ? (
          <p className="mt-4 text-slate-400">История пока пустая.</p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[720px] border-separate border-spacing-y-2 text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Событие</th>
                  <th className="px-3 py-2">Вариант</th>
                  <th className="px-3 py-2">Ставка</th>
                  <th className="px-3 py-2">Результат</th>
                  <th className="px-3 py-2">Выплата</th>
                  <th className="px-3 py-2">Прибыль</th>
                </tr>
              </thead>
              <tbody>
                {member.predictions.map((prediction) => (
                  <tr className="bg-white/[0.045]" key={prediction.id}>
                    <td className="rounded-l-lg px-3 py-3">
                      <Link className="font-bold text-mint" href={`/rooms/${slug}/events/${prediction.eventId}`}>
                        {prediction.event.title}
                      </Link>
                    </td>
                    <td className="px-3 py-3">{prediction.selectedOption}</td>
                    <td className="px-3 py-3">{formatFC(prediction.stake)}</td>
                    <td className="px-3 py-3">{prediction.isWinner == null ? "ожидает" : prediction.isWinner ? "выигрыш" : "проигрыш"}</td>
                    <td className="px-3 py-3">{formatFC(prediction.payout)}</td>
                    <td className={`rounded-r-lg px-3 py-3 font-bold ${prediction.profit >= 0 ? "text-mint" : "text-coral"}`}>
                      {formatFC(prediction.profit, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
