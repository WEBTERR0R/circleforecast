import { createRoomAction } from "@/lib/actions";
import { Notice } from "@/components/Notice";

export default async function NewRoomPage({
  searchParams
}: {
  searchParams?: Promise<{ error?: string; success?: string }>;
}) {
  const query = (await searchParams) || {};
  return (
    <main className="container-page py-10">
      <div className="mx-auto max-w-2xl">
        <Notice error={query.error} success={query.success} />
        <div className="panel p-6 sm:p-8">
          <h1 className="text-3xl font-black">Создать комнату</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Комната будет приватной. Пароль хранится в хешированном виде, а новые участники получат стартовые 1 000 FC.
          </p>
          <form action={createRoomAction} className="mt-8 grid gap-5">
            <label className="grid gap-2">
              <span className="label">Название комнаты</span>
              <input className="field" name="roomName" placeholder="Друзья" required />
            </label>
            <label className="grid gap-2">
              <span className="label">Название сезона</span>
              <input className="field" name="seasonName" placeholder="Первый сезон" />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2">
                <span className="label">Ваше имя</span>
                <input className="field" name="ownerName" placeholder="Ваше имя" required />
              </label>
              <label className="grid gap-2">
                <span className="label">Email</span>
                <input className="field" type="email" name="ownerEmail" placeholder="you@example.com" required />
              </label>
            </div>
            <label className="grid gap-2">
              <span className="label">Пароль комнаты</span>
              <input className="field" type="password" name="password" minLength={4} required />
            </label>
            <button className="btn-primary" type="submit">
              Создать комнату
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
