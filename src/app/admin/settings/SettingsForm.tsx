"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveCentralWa, type Result } from "@/features/settings/actions";

export default function SettingsForm({ current, canEdit }: { current: string; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [v, setV] = useState(current ? `+${current}` : "");
  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await saveCentralWa({ number: v }); setMsg(r); if (r.ok) router.refresh(); }); }} className="space-y-2">
      <label htmlFor="wa" className="sr-only">Nomor WhatsApp pusat</label>
      <input id="wa" type="tel" inputMode="tel" disabled={!canEdit} value={v} onChange={(e) => setV(e.target.value)} placeholder="0812xxxxxxx" className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm disabled:bg-gray-100" />
      {canEdit ? <button disabled={pending || !v} className="w-full rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Simpan</button>
               : <p className="text-xs opacity-60">Hanya Super Admin yang dapat mengubah nomor ini.</p>}
      {msg && <p role="status" className={`rounded-md p-2 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </form>
  );
}
