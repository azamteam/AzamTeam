"use client";

import { useState, useTransition } from "react";
import { updateProfile, type Result } from "@/features/partner/actions";

const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

export default function ProfileForm({ fullName, phone }: { fullName: string; phone: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [v, setV] = useState({ fullName, phone });

  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => setMsg(await updateProfile(v))); }} className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
      <div><label htmlFor="fn" className="mb-1 block text-xs font-semibold">Nama lengkap</label><input id="fn" required className={f} value={v.fullName} onChange={(e) => setV({ ...v, fullName: e.target.value })} /></div>
      <div><label htmlFor="ph" className="mb-1 block text-xs font-semibold">Nomor WhatsApp</label><input id="ph" type="tel" inputMode="tel" required className={f} value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></div>
      <button disabled={pending} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Menyimpan…" : "Simpan profil"}</button>
      {msg && <p role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </form>
  );
}
