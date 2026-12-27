"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateLeadStatus, addLeadActivity, assignMarketing, saveCommission, type Result } from "@/features/crm/actions";
import { LEAD_STATUSES, LEAD_STATUS_LABEL } from "@/features/partner/labels";

const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const run = (fn: () => Promise<Result>, after?: () => void) =>
    start(async () => { const r = await fn(); setMsg(r); if (r.ok) { after?.(); router.refresh(); } });
  const note = msg && <p role="status" className={`rounded-md p-2 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>;
  return { pending, run, note };
}

export function StatusButtons({ leadId, current }: { leadId: string; current: string }) {
  const { pending, run, note } = useRun();
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {LEAD_STATUSES.map((s) => (
          <button key={s} disabled={pending || s === current} aria-pressed={s === current}
            onClick={() => (s !== "closed_lost" || confirm("Tandai lead ini batal?")) && run(() => updateLeadStatus({ leadId, status: s }))}
            className={`rounded-full px-3 py-1.5 text-sm ${s === current ? "bg-navy font-semibold text-white" : "bg-offwhite"} disabled:opacity-60`}>
            {LEAD_STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      {note}
    </>
  );
}

export function AssignForm({ leadId, current, staff }: { leadId: string; current: string | null; staff: { id: string; name: string }[] }) {
  const { pending, run, note } = useRun();
  const [v, setV] = useState(current ?? "");
  return (
    <>
      <div className="flex gap-2">
        <select className={f} value={v} onChange={(e) => setV(e.target.value)} aria-label="Marketing">
          <option value="">Belum ditugaskan</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button disabled={pending || v === (current ?? "")} onClick={() => run(() => assignMarketing({ leadId, marketingId: v || null }))}
          className="rounded-md bg-navy px-4 text-sm font-semibold text-white disabled:opacity-50">Simpan</button>
      </div>
      {note}
    </>
  );
}

export function ActivityForm({ leadId, hasPartner }: { leadId: string; hasPartner: boolean }) {
  const { pending, run, note } = useRun();
  const [type, setType] = useState("note");
  const [text, setText] = useState("");
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <select className={f} value={type} onChange={(e) => setType(e.target.value)} aria-label="Jenis aktivitas">
          <option value="note">Catatan</option><option value="call">Telepon</option><option value="wa">WhatsApp</option><option value="survey">Survey</option>
        </select>
        <textarea className={`${f} col-span-2`} rows={2} placeholder="Hasil follow-up…" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      {hasPartner && (
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} /> Tampilkan ke mitra (jangan tulis informasi internal)</label>
      )}
      <button disabled={pending || !text.trim()} onClick={() => run(() => addLeadActivity({ leadId, type, note: text, visibleToPartner: visible }), () => { setText(""); setVisible(false); })}
        className="w-full rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Catat</button>
      {note}
    </div>
  );
}

export function CommissionForm({ leadId }: { leadId: string }) {
  const { pending, run, note } = useRun();
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState("pending");
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <input className={f} inputMode="numeric" placeholder="Nominal (Rp)" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />
        <select className={f} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status komisi">
          <option value="pending">Menunggu</option><option value="approved">Disetujui</option><option value="paid">Dibayar</option>
        </select>
      </div>
      <button disabled={pending || !amount} onClick={() => run(() => saveCommission({ leadId, amount: Number(amount), status }), () => setAmount(""))}
        className="w-full rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Catat komisi</button>
      {note}
    </div>
  );
}
