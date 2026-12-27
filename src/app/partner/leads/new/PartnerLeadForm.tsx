"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createLead, type Result } from "@/features/partner/actions";

const BUDGETS = ["< Rp150 juta", "Rp150–250 juta", "Rp250–500 juta", "> Rp500 juta"];
const TIMELINES = ["Secepatnya", "1–3 bulan", "3–6 bulan", "Masih mencari info"];
const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

export default function PartnerLeadForm({ options, defaultListingId }: { options: { id: string; label: string }[]; defaultListingId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const r = await createLead({
        listingId: fd.get("listing"), name: fd.get("name"), phone: fd.get("phone"), consent: fd.get("consent") === "on",
        budgetRange: fd.get("budget") || null, purchaseTimeline: fd.get("timeline") || null,
      });
      setMsg(r);
      if (r.ok) router.push("/partner/leads");
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
      <div><label htmlFor="listing" className="mb-1 block text-xs font-semibold">Properti yang diminati</label>
        <select id="listing" name="listing" required defaultValue={defaultListingId} className={f}>
          <option value="">Pilih listing…</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select></div>
      <div><label htmlFor="name" className="mb-1 block text-xs font-semibold">Nama konsumen</label><input id="name" name="name" required minLength={2} maxLength={100} className={f} /></div>
      <div><label htmlFor="phone" className="mb-1 block text-xs font-semibold">Nomor WhatsApp konsumen</label><input id="phone" name="phone" type="tel" inputMode="tel" required minLength={9} maxLength={20} className={f} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label htmlFor="budget" className="mb-1 block text-xs font-semibold">Budget</label>
          <select id="budget" name="budget" defaultValue="" className={f}><option value="">—</option>{BUDGETS.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div><label htmlFor="timeline" className="mb-1 block text-xs font-semibold">Rencana beli</label>
          <select id="timeline" name="timeline" defaultValue="" className={f}><option value="">—</option>{TIMELINES.map((t) => <option key={t}>{t}</option>)}</select></div>
      </div>
      <label className="flex items-start gap-2 text-xs">
        <input type="checkbox" name="consent" required className="mt-0.5" />
        <span>Saya sudah memberi tahu konsumen dan memperoleh persetujuannya agar datanya diteruskan ke tim AZAM untuk keperluan penawaran properti.</span>
      </label>
      <button disabled={pending} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Menyimpan…" : "Simpan lead"}</button>
      {msg && !msg.ok && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">{msg.message}</p>}
    </form>
  );
}
