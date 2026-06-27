import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

export const metadata: Metadata = {
  title: "CircleForecast",
  description: "Приватная социальная игра прогнозов для друзей на виртуальные Forecast Coins.",
  icons: {
    icon: "/icon.svg"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
          <div className="container-page flex min-h-16 items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-3 font-black">
              <Logo />
            </Link>
            <nav className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <Link className="rounded-md px-3 py-2 hover:bg-white/8" href="/rooms">
                Мои комнаты
              </Link>
              <Link className="rounded-md px-3 py-2 hover:bg-white/8" href="/rooms/new">
                Создать
              </Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
