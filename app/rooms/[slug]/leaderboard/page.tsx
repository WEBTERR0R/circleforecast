import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AchievementBadge } from "@/components/AchievementBadge";
import { requireRoomMember } from "@/lib/auth";
import { formatFC, percent } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function LeaderboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const currentMember = await requireRoomMember(slug);
  if (!currentMember) redirect(`/rooms/${slug}/join`);
  const room = await prisma.room.findUnique({
    where: { slug },
    include: {
      members: {
        include: {
          user: true,
          achievements: { include: { achievement: true } }
        }
      },
      events: true
    }
  });
  if (!room) notFound();

  const byBalance = [...room.members].sort((a, b) => b.balance - a.balance || b.winsCount - a.winsCount);
  const byWins = [...room.members].sort((a, b) => b.winsCount - a.winsCount || b.balance - a.balance);
  const byAccuracy = [...room.members].sort((a, b) => b.accuracy - a.accuracy || b.predictionsCount - a.predictionsCount);
  const byStreak = [...room.members].sort((a, b) => b.bestWinStreak - a.bestWinStreak || b.currentWinStreak - a.currentWinStreak);
  const byEarned = [...room.members].sort((a, b) => b.totalEarned - a.totalEarned || b.balance - a.balance);
  const leader = byBalance[0];

  return (
    <main className="container-page py-8">
      <Link className="text-sm font-semibold text-mint" href={`/rooms/${slug}`}>
        Назад в комнату
      </Link>
      <section className="panel mt-5 p-6">
        <p className="badge border-mint/30 bg-mint/10 text-mint">Сезон: {room.currentSeasonName}</p>
        <h1 className="mt-4 text-4xl font-black">Рейтинг комнаты</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="stat">Событий всего<br /><b>{room.events.length}</b></div>
          <div className="stat">Лидер сезона<br /><b>{leader?.user.name || "—"}</b></div>
          <div className="stat">Джекпот<br /><span className="money">{formatFC(room.jackpotBalance)}</span></div>
        </div>
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Board title="По балансу" members={byBalance} slug={slug} metric={(member) => formatFC(member.balance)} />
        <Board title="По победам" members={byWins} slug={slug} metric={(member) => `${member.winsCount} побед`} />
        <Board title="По точности" members={byAccuracy} slug={slug} metric={(member) => percent(member.accuracy)} />
        <Board title="По лучшей серии" members={byStreak} slug={slug} metric={(member) => `${member.bestWinStreak ?? 0} подряд`} />
        <Board title="По заработанным FC" members={byEarned} slug={slug} metric={(member) => formatFC(member.totalEarned ?? 0)} />
      </div>
    </main>
  );
}

function Board({
  title,
  members,
  slug,
  metric
}: {
  title: string;
  slug: string;
  members: Array<{
    id: string;
    user: { name: string };
    balance: number;
    accuracy: number;
    winsCount: number;
    lossesCount: number;
    currentWinStreak: number;
    achievements: Array<{ achievement: { id: string; name: string; icon: string } }>;
  }>;
  metric: (member: {
    balance: number;
    totalEarned?: number;
    winsCount: number;
    bestWinStreak?: number;
    accuracy: number;
  }) => string;
}) {
  return (
    <section className="panel p-5">
      <h2 className="text-2xl font-black">{title}</h2>
      <div className="mt-4 space-y-3">
        {members.map((member, index) => (
          <Link href={`/rooms/${slug}/members/${member.id}`} className="block rounded-lg border border-white/10 bg-ink/45 p-4 hover:border-mint/40" key={member.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-lg font-black">{index + 1}. {member.user.name}</p>
                <p className="mt-1 text-sm text-slate-400">
                  {member.winsCount} побед · {member.lossesCount} поражений · {percent(member.accuracy)} · серия {member.currentWinStreak}
                </p>
              </div>
              <p className="text-xl font-black text-gold">{metric(member)}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {member.achievements.slice(0, 4).map(({ achievement }) => (
                <AchievementBadge key={achievement.id} name={achievement.name} icon={achievement.icon} />
              ))}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
