import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Notice } from "@/components/Notice";
import { createEventAction } from "@/lib/actions";
import { requireRoomMember, isAdminRole } from "@/lib/auth";
import { formatFC } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function NewEventPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const { slug } = await params;
  const query = (await searchParams) || {};
  const room = await prisma.room.findUnique({ where: { slug } });
  if (!room) notFound();
  const member = await requireRoomMember(slug);
  if (!member) redirect(`/rooms/${slug}/join`);
  if (!isAdminRole(member.role)) redirect(`/rooms/${slug}?error=${encodeURIComponent("Создавать события может только админ.")}`);

  const action = createEventAction.bind(null, slug);
  return (
    <main className="container-page py-10">
      <div className="mx-auto max-w-3xl">
        <Notice error={query.error} success={query.success} />
        <div className="mb-5">
          <Link className="text-sm font-semibold text-mint" href={`/rooms/${slug}`}>
            Назад в комнату
          </Link>
        </div>
        <div className="panel p-6 sm:p-8">
          <h1 className="text-3xl font-black">Создать событие</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Минимум два варианта ответа. По умолчанию прогноз нельзя изменить после отправки.
          </p>
          <form action={action} className="mt-8 grid gap-5">
            <label className="grid gap-2">
              <span className="label">Вопрос события</span>
              <input className="field" name="title" placeholder="Этим летом кто-то из нашей компании переедет в другой город?" required />
            </label>
            <label className="grid gap-2">
              <span className="label">Описание</span>
              <textarea className="field min-h-28" name="description" placeholder="Контекст, критерии проверки, договорённости..." />
            </label>
            <label className="grid gap-2">
              <span className="label">Варианты ответа</span>
              <textarea className="field min-h-24" name="options" defaultValue={"Да\nНет"} required />
              <span className="text-xs text-slate-500">Каждый вариант с новой строки или через запятую.</span>
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2">
                <span className="label">Дедлайн прогнозов</span>
                <input className="field" type="datetime-local" name="predictionDeadline" required />
              </label>
              <label className="grid gap-2">
                <span className="label">Дата проверки результата</span>
                <input className="field" type="datetime-local" name="resolutionDate" required />
              </label>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2">
                <span className="label">Минимальная ставка</span>
                <input className="field" type="number" name="minStake" min={1} defaultValue={50} required />
              </label>
              <label className="grid gap-2">
                <span className="label">Максимальная ставка</span>
                <input className="field" type="number" name="maxStake" min={1} defaultValue={500} required />
              </label>
            </div>
            <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-4">
              <input className="mt-1 accent-mint" type="checkbox" name="useJackpot" disabled={room.jackpotBalance <= 0} />
              <span>
                <span className="block font-bold">Использовать джекпот комнаты</span>
                <span className="text-sm text-slate-400">Сейчас доступно {formatFC(room.jackpotBalance)}. Сумма будет добавлена к банку при расчёте.</span>
              </span>
            </label>
            <label className="grid gap-2">
              <span className="label">Правила</span>
              <textarea className="field min-h-24" name="rules" placeholder="Как понять, что событие случилось, и кто подтверждает результат." />
            </label>
            <button className="btn-primary" type="submit">
              Создать событие
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
