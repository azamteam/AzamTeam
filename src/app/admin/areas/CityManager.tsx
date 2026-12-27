"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCity, setCityActive, type Result } from "@/features/projects/actions";

interface City { id: string; name: string; province: string | null; is_active: boolean; projects: number }

export default function CityManager({ cities }: { cities: City[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [name, setName] = useState("");
  const [province, setProvince] = useState("Jawa Tengah");

  function run(fn: () => Promise<Result>, after?: () => void) {
    start(async () => { const r = await fn(); setMsg(r); if (r.ok) { after?.(); router.refresh(); } });
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {cities.map((c) => (
          <li key={c.id} className="flex items-center justify-between rounded-lg bg-white p-3 shadow-sm">
            <div>
              <p className="font-semibold">{c.name}</p>
              <p className="text-xs opacity-60">{c.province} · {c.projects} proyek</p>
            </div>
            <button disabled={pending}
              onClick={() => (c.is_active && !confirm(`Menonaktifkan ${c.name} menyembunyikan semua proyeknya dari publik. Lanjutkan?`)) || run(() => setCityActive({ cityId: c.id, active: !c.is_active }))}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${c.is_active ? "bg-green-100 text-green-800" : "bg-gray-200"}`}>
              {c.is_active ? "Aktif" : "Nonaktif"}
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-lg bg-white p-3 shadow-sm">
        <p className="text-sm font-semibold">Tambah kota</p>
        <div className="grid grid-cols-2 gap-2">
          <input className="rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Nama kota/kabupaten" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Provinsi" value={province} onChange={(e) => setProvince(e.target.value)} />
        </div>
        <button disabled={pending || name.trim().length < 2} onClick={() => run(() => createCity({ name, province }), () => setName(""))}
          className="w-full rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Tambah</button>
      </div>
      {msg && <p role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </div>
  );
}
