"use client";

import { useState } from "react";

export default function ShareButton({ title, className }: { title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { /* dibatalkan pengguna */ }
  }
  return <button type="button" onClick={share} className={className ?? "rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-semibold"}>{copied ? "Link disalin ✓" : "Bagikan listing"}</button>;
}
