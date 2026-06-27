import { Ban, CheckCircle2, Lock, Trash2 } from "@/components/Icons";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AchievementBadge } from "@/components/AchievementBadge";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { CopyButton } from "@/components/CopyButton";
import { Countdown } from "@/components/Countdown";
import { Notice } from "@/components/Notice";
import { cancelEventAction, deleteEventAction, lockEventAction, resolveEventAction, submitPredictionAction } from "@/lib/actions";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { eventStatusLabel, formatDate, formatFC } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function EventPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string; eventId: string }>;
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const { slug, eventId } = await params;
  const query = (await searchParams) || {};
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      room: {
        include: {
          members: { include: { user: true } }
        }
      },
      predictions: {
        include: {
          user: true,
          roomMember: {
            include: {
              achievements: { include: { achievement: true } }
            }
          }
        },
        orderBy: { createdAt: "asc" }
      }
    }
  });
  if (!event || event.room.slug !== slug) notFound();

  const user = await getCurrentUser();
  const currentMember = user ? event.room.members.find((member) => member.userId === user.id) : null;
  if (!currentMember) redirect(`/rooms/${slug}/join`);
  const isAdmin = isAdminRole(currentMember?.role);
  const options = event.options as string[];
  const now = new Date();
  const deadlinePassed = event.predictionDeadline <= now;
  const existingPrediction = currentMember
    ? event.predictions.find((prediction) => prediction.roomMemberId === currentMember.id)
    : null;
  const visiblePool = event.totalPool + (event.useJackpot ? event.jackpotAmountUsed : 0);
  const optionPools = options.map((option) => {
    const stake = event.predictions
      .filter((prediction) => prediction.selectedOption === option)
      .reduce((sum, prediction) => sum + prediction.stake, 0);
    return { option, stake };
  });
  const report = buildReport(event.title, event.correctOption, visiblePool, event.predictions);

  return (
    <main className="container-page py-8">
      <Notice error={query.error} success={query.success} />
      <Link className="text-sm font-semibold text-mint" href={`/rooms/${slug}`}>
        Назад в комнату
      </Link>

      <section className="mt-5 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="panel p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="badge">{eventStatusLabel(event.status)}</span>
              <h1 className="mt-4 text-3xl font-black sm:text-4xl">{event.title}</h1>
              <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-300">{event.description || "Описание не добавлено."}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-400">Общий банк</p>
              <p className="text-3xl font-black text-gold">{formatFC(visiblePool)}</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="stat">Дедлайн<br /><b>{formatDate(event.predictionDeadline)}</b></div>
            <div className="stat">Проверка<br /><b>{formatDate(event.resolutionDate)}</b></div>
            <div className="stat">Мин. ставка<br /><b>{formatFC(event.minStake)}</b></div>
            <div className="stat">Макс. ставка<br /><b>{formatFC(event.maxStake)}</b></div>
          </div>
          {event.status === "open" && !deadlinePassed && (
            <div className="mt-5">
              <Countdown target={event.predictionDeadline} prefix="До дедлайна" />
            </div>
          )}
          {event.useJackpot && (
            <div className="mt-5 rounded-lg border border-gold/30 bg-gold/10 p-4 text-sm font-semibold text-gold">
              В расчёте будет использован джекпот комнаты: {formatFC(event.jackpotAmountUsed)}.
            </div>
          )}
        </div>

        <div className="panel p-5">
          <h2 className="text-xl font-black">Банк по вариантам</h2>
          <div className="mt-4 space-y-4">
            {optionPools.map(({ option, stake }) => {
              const width = event.totalPool > 0 ? Math.round((stake / event.totalPool) * 100) : 0;
              return (
                <div key={option}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-bold">{option}</span>
                    <span className="text-gold">{formatFC(stake)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-mint" style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="panel p-6">
          <h2 className="text-2xl font-black">Прогноз</h2>
          {!currentMember ? (
            <div className="mt-4 rounded-lg border border-gold/30 bg-gold/10 p-4 text-sm text-gold">
              <Link className="font-bold underline" href={`/rooms/${slug}/join`}>Войдите в комнату</Link>, чтобы сделать прогноз.
            </div>
          ) : existingPrediction ? (
            <div className="mt-4 rounded-lg border border-mint/30 bg-mint/10 p-4">
              <p className="font-bold text-mint">Ваш прогноз принят</p>
              <p className="mt-1 text-sm text-slate-300">
                Вариант: {existingPrediction.selectedOption}, ставка {formatFC(existingPrediction.stake)}.
              </p>
            </div>
          ) : event.status !== "open" || deadlinePassed ? (
            <div className="mt-4 rounded-lg border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              Новые прогнозы закрыты.
            </div>
          ) : (
            <form action={submitPredictionAction.bind(null, slug, event.id)} className="mt-5 grid gap-4">
              <label className="grid gap-2">
                <span className="label">Выберите вариант</span>
                <select className="field" name="selectedOption" required>
                  {options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2">
                <span className="label">Ставка FC</span>
                <input className="field" type="number" name="stake" min={event.minStake} max={Math.min(event.maxStake, currentMember.balance)} defaultValue={event.minStake} required />
                <span className="text-xs text-slate-500">Ваш баланс: {formatFC(currentMember.balance)}.</span>
              </label>
              <button className="btn-primary" type="submit">
                Сделать прогноз
              </button>
            </form>
          )}
        </div>

        <div className="panel p-5">
          <h2 className="text-xl font-black">Правила</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-300">
            {event.rules || "Админ комнаты указывает правильный вариант после проверки результата. Победители делят банк пропорционально ставкам."}
          </p>
        </div>
      </section>

      {isAdmin && (
        <section className="panel mt-6 p-6">
          <h2 className="text-2xl font-black">Админские действия</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            {event.status === "open" && (
              <form action={lockEventAction.bind(null, slug, event.id)}>
                <button className="btn-secondary" type="submit">
                  <Lock className="size-4" /> Закрыть прогнозы
                </button>
              </form>
            )}
            {event.status !== "resolved" && event.status !== "cancelled" && (
              <form action={cancelEventAction.bind(null, slug, event.id)}>
                <button className="btn-danger" type="submit">
                  <Ban className="size-4" /> Отменить событие
                </button>
              </form>
            )}
            <form action={deleteEventAction.bind(null, slug, event.id)}>
              <ConfirmSubmitButton
                className="btn-danger"
                message="Удалить событие? Если событие не завершено, ставки будут возвращены участникам. История события будет удалена."
              >
                <Trash2 className="size-4" /> Удалить событие
              </ConfirmSubmitButton>
            </form>
          </div>
          {event.status !== "resolved" && event.status !== "cancelled" && (
            <form action={resolveEventAction.bind(null, slug, event.id)} className="mt-5 flex flex-col gap-3 sm:flex-row">
              <select className="field sm:max-w-xs" name="correctOption" required>
                {options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <button className="btn-primary" type="submit">
                <CheckCircle2 className="size-4" /> Указать результат и рассчитать
              </button>
            </form>
          )}
        </section>
      )}

      <section className="panel mt-6 overflow-hidden p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-black">Участники и ставки</h2>
          {event.status === "resolved" && <CopyButton text={report} label="Скопировать итоги" />}
        </div>
        {event.predictions.length === 0 ? (
          <div className="mt-5 rounded-lg border border-white/10 bg-white/5 p-6 text-center text-slate-400">Прогнозов пока нет.</div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[760px] border-separate border-spacing-y-2 text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Участник</th>
                  <th className="px-3 py-2">Вариант</th>
                  <th className="px-3 py-2">Ставка</th>
                  <th className="px-3 py-2">Победитель</th>
                  <th className="px-3 py-2">Выплата</th>
                  <th className="px-3 py-2">Прибыль</th>
                  <th className="px-3 py-2">Баланс</th>
                </tr>
              </thead>
              <tbody>
                {event.predictions.map((prediction) => (
                  <tr className="bg-white/[0.045]" key={prediction.id}>
                    <td className="rounded-l-lg px-3 py-3 font-bold">{prediction.user.name}</td>
                    <td className="px-3 py-3">{prediction.selectedOption}</td>
                    <td className="px-3 py-3">{formatFC(prediction.stake)}</td>
                    <td className="px-3 py-3">{prediction.isWinner == null ? "—" : prediction.isWinner ? "да" : "нет"}</td>
                    <td className="px-3 py-3">{formatFC(prediction.payout)}</td>
                    <td className={`px-3 py-3 font-bold ${prediction.profit >= 0 ? "text-mint" : "text-coral"}`}>
                      {formatFC(prediction.profit, true)}
                    </td>
                    <td className="rounded-r-lg px-3 py-3 text-gold">{formatFC(prediction.roomMember.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {event.status === "resolved" && (
        <section className="panel mt-6 p-6">
          <h2 className="text-2xl font-black">Итоги</h2>
          {event.winningPool === 0 ? (
            <p className="mt-4 rounded-lg border border-gold/30 bg-gold/10 p-4 font-semibold text-gold">
              Никто не угадал. Банк события ушёл в джекпот комнаты.
            </p>
          ) : null}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="stat">Общий банк<br /><span className="money">{formatFC(visiblePool)}</span></div>
            <div className="stat">Банк победителей<br /><span className="money">{formatFC(event.winningPool)}</span></div>
            <div className="stat">Банк проигравших<br /><span className="money">{formatFC(event.losingPool)}</span></div>
            <div className="stat">Джекпот<br /><span className="money">{formatFC(event.jackpotAmountUsed)}</span></div>
            <div className="stat">Правильный вариант<br /><b>{event.correctOption}</b></div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {event.predictions.flatMap((prediction) =>
              prediction.roomMember.achievements.map(({ achievement }) => (
                <AchievementBadge key={`${prediction.id}-${achievement.id}`} name={achievement.name} icon={achievement.icon} />
              ))
            )}
          </div>
        </section>
      )}
    </main>
  );
}

function buildReport(
  title: string,
  correctOption: string | null,
  totalPool: number,
  predictions: Array<{
    user: { name: string };
    stake: number;
    payout: number;
    profit: number;
    isWinner: boolean | null;
  }>
) {
  const lines = [
    `Итоги события: ${title}`,
    "",
    `Правильный вариант: ${correctOption || "не указан"}`,
    `Общий банк: ${formatFC(totalPool)}`,
    ""
  ];
  for (const prediction of predictions) {
    if (prediction.isWinner) {
      lines.push(
        `${prediction.user.name}: ставка ${formatFC(prediction.stake)}, выигрыш ${formatFC(prediction.payout)}, прибыль ${formatFC(prediction.profit, true)}`
      );
    } else {
      lines.push(`${prediction.user.name}: ставка ${formatFC(prediction.stake)}, проигрыш ${formatFC(-prediction.stake)}`);
    }
  }
  return lines.join("\n");
}
