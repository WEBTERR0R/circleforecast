import Link from "next/link";
import { Notice } from "@/components/Notice";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatFC } from "@/lib/format";

export default async function RoomsPage({
  searchParams
}: {
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const query = (await searchParams) || {};
  const user = await getCurrentUser();
  const memberships = user
    ? await prisma.roomMember.findMany({
        where: { userId: user.id },
        include: {
          room: {
            include: {
              _count: { select: { members: true, events: true } }
            }
          }
        },
        orderBy: { joinedAt: "desc" }
      })
    : [];

  return (
    <main className="container-page py-10">
      <Notice error={query.error} success={query.success} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black">Мои комнаты</h1>
          <p className="mt-2 text-slate-400">Комнаты привязаны к email, с которым вы входили.</p>
        </div>
        <Link className="btn-primary" href="/rooms/new">
          Создать комнату
        </Link>
      </div>

      {memberships.length === 0 ? (
        <div className="panel mt-8 p-8 text-center">
          <h2 className="text-xl font-black">Пока нет комнат</h2>
          <p className="mt-2 text-slate-400">Создайте комнату или откройте ссылку-приглашение от друзей.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {memberships.map((membership) => (
            <Link href={`/rooms/${membership.room.slug}`} className="panel p-5 transition hover:border-mint/50" key={membership.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="badge">{membership.role}</p>
                  <h2 className="mt-3 text-2xl font-black">{membership.room.name}</h2>
                  <p className="mt-2 text-sm text-slate-400">{membership.room.currentSeasonName}</p>
                </div>
                <p className="text-right text-xl font-black text-gold">{formatFC(membership.balance)}</p>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-slate-300">
                <div className="stat">{membership.room._count.members} участников</div>
                <div className="stat">{membership.room._count.events} событий</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
