import { ArrowRight, BadgeCheck, Coins, ShieldCheck, Trophy } from "@/components/Icons";
import Link from "next/link";
import { Notice } from "@/components/Notice";
import { formatFC } from "@/lib/format";

export default async function Home({
  searchParams
}: {
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const query = (await searchParams) || {};

  return (
    <main>
      <section className="container-page grid gap-10 pb-16 pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:pb-24 lg:pt-20">
        <div className="flex flex-col justify-center">
          <Notice error={query.error} />
          <h1 className="max-w-3xl text-4xl font-black leading-tight sm:text-6xl">
            Прогнозы для друзей на виртуальные монеты
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            Создавай приватные события, приглашай друзей, ставьте Forecast Coins и выясняйте, кто настоящий
            оракул вашей компании.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/rooms/new" className="btn-primary">
              Создать комнату <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-8 rounded-lg border border-mint/30 bg-mint/10 p-4 text-sm leading-6 text-mint">
            CircleForecast использует только виртуальные монеты FC. Они не имеют денежной ценности, их нельзя
            купить, продать, вывести или обменять.
          </div>
        </div>

        <div className="panel p-4 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-mint">Приватная комната</p>
              <h2 className="mt-1 text-2xl font-black">Создайте первый прогноз</h2>
            </div>
            <span className="badge border-gold/30 bg-gold/10 text-gold">Старт 1 000 FC</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Вы", "1 000 FC", "Владелец"],
              ["Друг", "1 000 FC", "Участник"],
              ["Гость", "1 000 FC", "Участник"]
            ].map(([name, balance, tag]) => (
              <div key={name} className="stat">
                <p className="text-sm text-slate-400">{name}</p>
                <p className="mt-2 text-2xl font-black text-gold">{balance}</p>
                <p className="mt-2 text-xs font-bold text-mint">{tag}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-lg border border-white/10 bg-ink/70 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="badge border-mint/30 bg-mint/10 text-mint">Открыто</p>
                <h3 className="mt-3 text-xl font-black">Создайте событие с вариантами ответа</h3>
                <p className="mt-2 text-sm text-slate-400">Банк события: <span className="money">0 FC</span></p>
              </div>
              <div className="min-w-40 rounded-lg bg-white/5 p-3">
                <p className="text-xs uppercase text-slate-500">Варианты</p>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between"><span>Да</span><span className="text-mint">0 FC</span></div>
                  <div className="flex justify-between"><span>Нет</span><span className="text-gold">0 FC</span></div>
                </div>
              </div>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[8%] rounded-full bg-mint" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-white/10 bg-white/[0.025] py-14">
        <div className="container-page">
          <h2 className="text-3xl font-black">Как это работает</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ["1", "Создай приватную комнату."],
              ["2", "Пригласи друзей по ссылке."],
              ["3", "Создайте событие с вариантами ответа."],
              ["4", "Ставьте виртуальные FC."],
              ["5", "После результата победители забирают банк."],
              ["6", "Получайте ачивки и поднимайтесь в рейтинге."]
            ].map(([step, text]) => (
              <div className="panel-soft p-5" key={step}>
                <span className="grid size-9 place-items-center rounded-lg bg-mint font-black text-ink">{step}</span>
                <p className="mt-4 font-semibold text-slate-200">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page grid gap-6 py-14 lg:grid-cols-2">
        <div className="panel p-6">
          <ShieldCheck className="size-9 text-mint" />
          <h2 className="mt-4 text-3xl font-black">Без реальных денег</h2>
          <div className="mt-5 grid gap-3 text-sm font-semibold text-slate-300 sm:grid-cols-2">
            {["только виртуальные монеты", "нет пополнений", "нет вывода", "нет платежей", "нет комиссий", "просто игра для своих"].map(
              (item) => (
                <div className="flex items-center gap-2" key={item}>
                  <BadgeCheck className="size-4 text-mint" />
                  {item}
                </div>
              )
            )}
          </div>
        </div>
        <div className="panel p-6">
          <Coins className="size-9 text-gold" />
          <h2 className="mt-4 text-3xl font-black">Пример расчёта банка</h2>
          <p className="mt-4 text-sm leading-6 text-slate-300">
            Общий банк: <span className="money">{formatFC(600)}</span>. Участник 1 поставил 200 FC на “Да”,
            участник 2 — 300 FC на “Да”, участник 3 — 100 FC на “Нет”. Правильный ответ: “Да”.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="stat"><Trophy className="mb-2 size-4 text-mint" />Участник 1: +40 FC</div>
            <div className="stat"><Trophy className="mb-2 size-4 text-mint" />Участник 2: +60 FC</div>
            <div className="stat text-coral">Участник 3: -100 FC</div>
          </div>
        </div>
      </section>
    </main>
  );
}
