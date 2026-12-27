"use client";

import { useState } from "react";

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try { // fallback untuk browser/konteks tanpa Clipboard API
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch { return false; }
  }
}

export default function CopyButton({ text, label = "Salin", className }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");
  return (
    <button type="button" className={className ?? "rounded-lg bg-offwhite px-3 py-2 text-sm font-semibold"}
      onClick={async () => { setState((await copyText(text)) ? "ok" : "fail"); setTimeout(() => setState("idle"), 2000); }}>
      {state === "ok" ? "Tersalin ✓" : state === "fail" ? "Gagal, salin manual" : label}
    </button>
  );
}
