import Link from "next/link";
import { joinRoomAction } from "@/lib/actions";
import { prisma } from "@/lib/prisma";
import { Notice } from "@/components/Notice";

export default async function JoinRoomPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const { slug } = await params;
  const query = (await searchParams) || {};
  const room = await prisma.room.findUnique({ where: { slug } });
  const action = joinRoomAction.bind(null, slug);

  return (
    <main className="container-page py-10">
      <div className="mx-auto max-w-xl">
        <Notice error={query.error} success={query.success} />
        <div className="panel p-6 sm:p-8">
          <p className="badge border-mint/30 bg-mint/10 text-mint">Приватная комната</p>
          <h1 className="mt-4 text-3xl font-black">{room?.name || "Комната"}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Введите имя, email и пароль комнаты. Если вы уже состоите в комнате, дубль не будет создан.
          </p>
          <form action={action} className="mt-8 grid gap-5">
            <label className="grid gap-2">
              <span className="label">Имя пользователя</span>
              <input className="field" name="name" placeholder="Ваше имя" required />
            </label>
            <label className="grid gap-2">
              <span className="label">Email</span>
              <input className="field" type="email" name="email" placeholder="you@example.com" required />
            </label>
            <label className="grid gap-2">
              <span className="label">Пароль комнаты</span>
              <input className="field" type="password" name="password" required />
            </label>
            <button className="btn-primary" type="submit">
              Войти в комнату
            </button>
          </form>
          <Link className="mt-4 inline-flex text-sm font-semibold text-mint" href="/">
            Вернуться на главную
          </Link>
        </div>
      </div>
    </main>
  );
}
