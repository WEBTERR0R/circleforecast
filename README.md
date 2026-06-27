# CircleForecast

CircleForecast — приватная социальная игра прогнозов для друзей на виртуальные монеты **FC, Forecast Coins**.

Это не betting-платформа, не казино и не букмекерский сервис. В приложении нет реальных денег, платежей, пополнений, вывода средств, комиссий или реальных призов. FC не имеют денежной ценности, их нельзя купить, продать, обменять или вывести.

## Стек

- Next.js App Router
- TypeScript
- Tailwind CSS
- Prisma
- PostgreSQL
- Neon Database
- Vercel-ready архитектура

## Локальный запуск

### Вариант без Neon: локальный PostgreSQL через Docker

Если Docker Desktop установлен, Neon для локального запуска не нужен. Поднимите PostgreSQL локально:

```bash
docker compose up -d
```

Создайте `.env` в корне проекта:

```powershell
@"
DATABASE_URL="postgresql://circleforecast:circleforecast@localhost:5432/circleforecast?schema=public"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
"@ | Set-Content -Encoding UTF8 .env
```

Затем запустите миграции, seed и dev-сервер:

```bash
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000).

### Вариант с внешним PostgreSQL или Neon

```bash
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

## Если Prisma engine не скачивается на Windows

Если команда `npx prisma generate` падает на загрузке Prisma engine для Windows, например:

```text
request to https://binaries.prisma.sh/.../windows/schema-engine.exe.gz.sha256 failed
```

это обычно не ошибка кода приложения, а проблема доступа к `binaries.prisma.sh`, прокси, VPN, провайдера или временной сетевой блокировки.

Сначала попробуйте в PowerShell:

```powershell
$env:PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING="1"
npx prisma generate
```

Если генерация прошла, продолжайте обычный запуск:

```powershell
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Если ошибка повторяется:

- попробуйте другую сеть, мобильный интернет или VPN;
- проверьте, что `prisma` и `@prisma/client` одной версии в `package.json`;
- повторите `npm install`, затем `npx prisma generate`;
- не меняйте базу на SQLite: проект рассчитан на PostgreSQL через Prisma.

В этом проекте команда `npm run build` уже выполняет `prisma generate && next build`. Отдельный `postinstall` намеренно не включён, чтобы локальный `npm install` не падал целиком, если именно загрузка Prisma engine временно недоступна. На Vercel генерация Prisma запускается во время build-команды.

## Переменные окружения

Скопируйте `.env.example` в `.env`:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST.neon.tech/DBNAME?sslmode=require"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

`DATABASE_URL` должен указывать на PostgreSQL. SQLite не используется как основная база для продакшена, потому что Vercel — serverless-платформа, а PostgreSQL через Neon лучше подходит для сетевого продакшен-деплоя, миграций Prisma и масштабирования.

Если при `npx prisma migrate dev` появляется ошибка `Environment variable not found: DATABASE_URL`, значит в корне проекта нет файла `.env` или в нём не заполнена переменная `DATABASE_URL`.

Создать файл `.env` в PowerShell можно так:

```powershell
@"
DATABASE_URL="ВСТАВЬТЕ_СЮДА_СТРОКУ_ИЗ_NEON"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
"@ | Set-Content -Encoding UTF8 .env
```

Файл должен называться именно `.env`, не `.env.txt`. После этого повторите:

```powershell
npx prisma migrate dev
npx prisma db seed
npm run dev
```

## Neon PostgreSQL

1. Создайте аккаунт на [Neon](https://neon.tech/).
2. Создайте новый проект.
3. Откройте раздел подключения.
4. Скопируйте строку подключения PostgreSQL.
5. Вставьте её в `.env` как `DATABASE_URL`.
6. Примените миграцию:

```bash
npx prisma migrate dev
```

7. Запустите seed:

```bash
npx prisma db seed
```

## GitHub

```bash
git init
git add .
git commit -m "Initial CircleForecast MVP"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

## Vercel

1. Загрузите код в GitHub.
2. Создайте проект в [Vercel](https://vercel.com/).
3. Подключите GitHub-репозиторий.
4. В настройках проекта добавьте переменные окружения:
   - `DATABASE_URL`
   - `NEXT_PUBLIC_APP_URL`, например `https://your-project.vercel.app`
5. Для первого деплоя примените миграции к Neon:

```bash
npx prisma migrate deploy
```

6. Сборка и запуск:

```bash
npm run build
npm start
```

На Vercel команда build уже вызывает `prisma generate` через `npm run build`.

## Продакшен-команды

```bash
npx prisma migrate deploy
npm run build
npm start
```

## Как работает FC

Каждый новый участник комнаты получает стартовый баланс **1 000 FC**. FC — внутренняя виртуальная валюта игры. Она нужна только для дружеских прогнозов внутри закрытой комнаты.

Участник выбирает вариант ответа и ставит FC. Ставка сразу списывается с баланса и добавляется в банк события. Один участник может сделать только один прогноз на событие.

## Расчёт выигрышей

После результата админ выбирает правильный вариант. Победители делят весь банк события пропорционально своим ставкам:

```text
payout = winnerStake / winningPool * totalPool
profit = payout - winnerStake
```

Если общий банк 600 FC, участник поставил 200 FC на правильный вариант, а общий банк победителей 500 FC, он получает 240 FC выплаты и +40 FC чистой прибыли.

## Джекпот комнаты

Если никто не угадал правильный вариант, банк события уходит в `jackpotBalance` комнаты. При создании будущего события админ может включить использование джекпота. Тогда текущий джекпот добавляется к общему банку при расчёте, а после завершения события сбрасывается.

## MVP-функции

- Создание приватной комнаты.
- Вход по имени, email и паролю комнаты.
- Хеширование пароля комнаты.
- Стартовый баланс 1 000 FC.
- Создание событий с вариантами, дедлайном, лимитами ставок и правилами.
- Прогнозы с моментальным списанием ставки.
- Запрет повторного прогноза.
- Закрытие прогнозов.
- Отмена события с возвратом ставок.
- Расчёт выплат победителям.
- Джекпот, если победителей нет.
- Ежедневный бонус +100 FC раз в 24 часа.
- Админский бонус участнику.
- Ачивки.
- Рейтинги по балансу, победам, точности, серии и заработанным FC.
- Профиль участника с историей прогнозов.
- Production seed для системных ачивок.

## Важное ограничение MVP

В MVP нет OAuth и полноценной пользовательской сессии. Используется простой механизм cookie по email после входа в комнату. Этого достаточно для приватного прототипа маленьких групп друзей, но перед публичным запуском стоит добавить полноценную авторизацию.
