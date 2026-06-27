"use client";

import { ClipboardCopy } from "@/components/Icons";
import { useState } from "react";

export function CopyButton({ text, label = "Скопировать" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setDone(true);
    window.setTimeout(() => setDone(false), 1800);
  }

  return (
    <button type="button" className="btn-secondary" onClick={copy}>
      <ClipboardCopy className="size-4" />
      {done ? "Скопировано" : label}
    </button>
  );
}
