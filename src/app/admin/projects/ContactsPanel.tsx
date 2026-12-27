"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveContact, deleteContact, type Result } from "@/features/projects/actions";

interface Contact { id: string; marketing_id: string | null; whatsapp_number: string; is_active: boolean }
interface Props { projectId: string; contacts: Contact[]; staff: { id: string; name: string }[] }

const input = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

export default function ContactsPanel({ projectId, contacts, staff }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [marketingId, setMarketingId] = useState("");
  const [number, setNumber] = useState("");

  const nameOf = (id: string | null) => staff.find((s) => s.id === id)?.name ?? "Tanpa marketing";
  function run(fn: () => Promise<Result>, after?: () => void) {
    start(async () => { const r = await fn(); setMsg(r); if (r.ok) { after?.(); router.refresh(); } });
  }

  return (
    <section className="space-y-3 rounded-lg bg-white p-3 shadow-sm">
      <h2 className="font-semibold">Kontak WhatsApp proyek</h2>
      <p className="text-xs opacity-70">
        Konsumen diarahkan ke marketing aktif di bawah ini. Jika tidak ada kontak aktif (atau marketing nonaktif), otomatis ke WhatsApp pusat.
      </p>

      <ul className="space-y-2">
        {contacts.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg border p-2 text-sm">
            <div>
              <p className="font-medium">{nameOf(c.marketing_id)}</p>
              <p className="text-xs opacity-70">+{c.whatsapp_number}</p>
            </div>
            <div className="flex gap-1 text-xs">
              <button disabled={pending} onClick={() => run(() => saveContact({ id: c.id, projectId, marketingId: c.marketing_id, whatsappNumber: c.whatsapp_number, isActive: !c.is_active }))}
                className={`rounded px-2 py-1 ${c.is_active ? "bg-green-100 text-green-800" : "bg-gray-200"}`}>{c.is_active ? "Aktif" : "Nonaktif"}</button>
              <button disabled={pending} onClick={() => confirm("Hapus kontak ini?") && run(() => deleteContact({ id: c.id, projectId }))} className="rounded bg-red-50 px-2 py-1 text-red-800">Hapus</button>
            </div>
          </li>
        ))}
        {contacts.length === 0 && <li className="text-sm opacity-60">Belum ada kontak: semua listing memakai WhatsApp pusat.</li>}
      </ul>

      <div className="grid grid-cols-2 gap-2">
        <select className={input} value={marketingId} onChange={(e) => setMarketingId(e.target.value)}>
          <option value="">Pilih marketing…</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input className={input} inputMode="tel" placeholder="0812xxxxxxx" value={number} onChange={(e) => setNumber(e.target.value)} />
      </div>
      <button disabled={pending || !marketingId || !number}
        onClick={() => run(() => saveContact({ projectId, marketingId, whatsappNumber: number, isActive: true }), () => { setNumber(""); setMarketingId(""); })}
        className="w-full rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Tambah kontak</button>

      {msg && <p role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </section>
  );
}
