"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveTemplate, setTemplateActive, deleteTemplate, type Result } from "@/features/templates/actions";
import { ALLOWED_PLACEHOLDERS, CHANNELS, SAMPLE_FACTS } from "@/features/templates/constants";
import { renderCopy } from "@/features/copy-generator/render-template";
import { CHANNEL_LABEL } from "@/features/partner/labels";

interface T { id: string; name: string; channel: string; body: string; is_active: boolean }
const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

export default function TemplateManager({ templates }: { templates: T[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState({ name: "", channel: "fb_ads", body: "" });

  const run = (fn: () => Promise<Result>, after?: () => void) => start(async () => { const r = await fn(); setMsg(r); if (r.ok) { after?.(); router.refresh(); } });
  function open(t?: T) { setEditing(t?.id ?? "new"); setDraft(t ? { name: t.name, channel: t.channel, body: t.body } : { name: "", channel: "fb_ads", body: "" }); setMsg(null); }
  const preview = draft.body ? renderCopy(draft.body, SAMPLE_FACTS).text : "";

  return (
    <div className="space-y-3">
      {msg && <p role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}

      <ul className="space-y-2">
        {templates.map((t) => (
          <li key={t.id} className="space-y-2 rounded-lg bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-semibold">{t.name}</p><p className="text-xs opacity-60">{CHANNEL_LABEL[t.channel] ?? t.channel}</p></div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.is_active ? "bg-green-100 text-green-800" : "bg-gray-200"}`}>{t.is_active ? "Aktif" : "Nonaktif"}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <button onClick={() => open(t)} className="rounded-md bg-offwhite px-3 py-1.5">Edit</button>
              <button disabled={pending} onClick={() => run(() => setTemplateActive({ id: t.id, active: !t.is_active }))} className="rounded-md bg-offwhite px-3 py-1.5">{t.is_active ? "Nonaktifkan" : "Aktifkan"}</button>
              <button disabled={pending} onClick={() => confirm("Hapus template ini?") && run(() => deleteTemplate({ id: t.id }))} className="rounded-md bg-red-50 px-3 py-1.5 text-red-800">Hapus</button>
            </div>
          </li>
        ))}
      </ul>

      {editing === null ? (
        <button onClick={() => open()} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white">+ Template baru</button>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); run(() => saveTemplate({ id: editing === "new" ? undefined : editing, ...draft }), () => setEditing(null)); }} className="space-y-3 rounded-lg bg-white p-3 shadow-sm">
          <h2 className="font-semibold">{editing === "new" ? "Template baru" : "Edit template"}</h2>
          <div className="grid grid-cols-2 gap-2">
            <input required className={f} placeholder="Nama (mis. Soft Selling)" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Nama template" />
            <select className={f} value={draft.channel} onChange={(e) => setDraft({ ...draft, channel: e.target.value })} aria-label="Kanal">
              {CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}
            </select>
          </div>
          <textarea required rows={8} className={f} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} aria-label="Isi template" />
          <p className="text-xs opacity-70">Placeholder: {ALLOWED_PLACEHOLDERS.map((p) => `{{${p}}}`).join(" ")}</p>
          {preview && (<div><p className="mb-1 text-xs font-semibold">Pratinjau (data contoh)</p><pre className="whitespace-pre-wrap rounded-md bg-offwhite p-3 text-sm">{preview}</pre></div>)}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg bg-offwhite px-4 py-2 text-sm font-semibold">Batal</button>
            <button disabled={pending} className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Simpan</button>
          </div>
        </form>
      )}
    </div>
  );
}
