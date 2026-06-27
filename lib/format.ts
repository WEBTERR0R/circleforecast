export function formatFC(value: number, signed = false) {
  const prefix = signed && value > 0 ? "+" : "";
  return `${prefix}${new Intl.NumberFormat("ru-RU").format(value)} FC`;
}

export function percent(value: number) {
  return `${Math.round(value)}%`;
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(date));
}

export function fullInviteUrl(slug: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/rooms/${slug}/join`;
}

export function slugify(input: string) {
  const fallback = `room-${Date.now().toString(36)}`;
  const slug = input
    .trim()
    .toLowerCase()
    .replace(/ё/g, "e")
    .replace(/[а-я]/g, (char) => {
      const map: Record<string, string> = {
        а: "a",
        б: "b",
        в: "v",
        г: "g",
        д: "d",
        е: "e",
        ж: "zh",
        з: "z",
        и: "i",
        й: "y",
        к: "k",
        л: "l",
        м: "m",
        н: "n",
        о: "o",
        п: "p",
        р: "r",
        с: "s",
        т: "t",
        у: "u",
        ф: "f",
        х: "h",
        ц: "c",
        ч: "ch",
        ш: "sh",
        щ: "sch",
        ъ: "",
        ы: "y",
        ь: "",
        э: "e",
        ю: "yu",
        я: "ya"
      };
      return map[char] ?? "";
    })
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return slug || fallback;
}

export function eventStatusLabel(status: string) {
  const labels: Record<string, string> = {
    draft: "Черновик",
    open: "Открыто",
    locked: "Закрыто для прогнозов",
    resolved: "Завершено",
    cancelled: "Отменено"
  };
  return labels[status] ?? status;
}
