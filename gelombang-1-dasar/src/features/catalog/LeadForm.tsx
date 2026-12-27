"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics/ga";

const BUDGETS = ["< Rp150 juta", "Rp150–250 juta", "Rp250–500 juta", "> Rp500 juta"];
const TIMELINES = ["Secepatnya", "1–3 bulan", "3–6 bulan", "Masih mencari info"];
const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

export default function LeadForm({ listingId, listingCode }: { listingId: string; listingCode?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("sending"); setError("");
    try {
      const res = await fetch("/api/leads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId, name: fd.get("name"), phone: fd.get("phone"), consent: fd.get("consent") === "on",
          budgetRange: fd.get("budget") || null, purchaseTimeline: fd.get("timeline") || null,
          website: fd.get("website") || undefined, source: "form",
        }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Gagal mengirim.");
      trackEvent("generate_lead", { method: "form", listing_code: listingCode });
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim."); setState("error");
    }
  }

  if (state === "done") {
    return <p role="status" className="rounded-xl bg-green-100 p-4 text-sm text-green-900">Terima kasih! Tim kami akan menghubungi Anda secepatnya.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="font-heading font-semibold">Minta dihubungi</h2>
      <p className="text-xs opacity-70">Lebih nyaman dihubungi daripada chat? Tinggalkan kontak Anda.</p>
      <div><label htmlFor="name" className="mb-1 block text-xs font-semibold">Nama</label><input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name" className={f} /></div>
      <div><label htmlFor="phone" className="mb-1 block text-xs font-semibold">Nomor WhatsApp/telepon</label><input id="phone" name="phone" type="tel" inputMode="tel" required minLength={9} maxLength={20} autoComplete="tel" className={f} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label htmlFor="budget" className="mb-1 block text-xs font-semibold">Budget</label>
          <select id="budget" name="budget" className={f} defaultValue=""><option value="">—</option>{BUDGETS.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div><label htmlFor="timeline" className="mb-1 block text-xs font-semibold">Rencana beli</label>
          <select id="timeline" name="timeline" className={f} defaultValue=""><option value="">—</option>{TIMELINES.map((t) => <option key={t}>{t}</option>)}</select></div>
      </div>
      {/* Honeypot: disembunyikan dari pengguna asli */}
      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-2 text-xs">
        <input type="checkbox" name="consent" required className="mt-0.5" />
        <span>Saya menyetujui data saya diproses untuk keperluan penawaran properti sesuai <a href="/kebijakan-privasi" target="_blank" className="text-navy underline">Kebijakan Privasi</a>.</span>
      </label>
      <button disabled={state === "sending"} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">
        {state === "sending" ? "Mengirim…" : "Kirim"}
      </button>
      {state === "error" && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">{error}</p>}
    </form>
  );
}
