"use client";

import { useState } from "react";
import { copyText } from "@/components/shared/CopyButton";
import { logCopy } from "@/features/partner/actions";
import { CHANNEL_LABEL } from "@/features/partner/labels";

export interface RenderedCopy { id: string; name: string; channel: string; text: string; missing: string[] }

export default function CopyPanel({ listingId, copies }: { listingId: string; copies: RenderedCopy[] }) {
  const [active, setActive] = useState(copies[0]?.id ?? "");
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [note, setNote] = useState<string | null>(null);

  const current = copies.find((c) => c.id === active);
  if (!current) return <p className="text-sm opacity-70">Belum ada template narasi. Hubungi admin AZAM.</p>;
  const text = edited[current.id] ?? current.text;

  async function copy() {
    setNote((await copyText(text)) ? "Narasi tersalin ✓" : "Gagal menyalin, salin manual dari kotak teks.");
    void logCopy({ templateId: current!.id, listingId });
  }
  async function share() {
    void logCopy({ templateId: current!.id, listingId });
    if (navigator.share) { try { await navigator.share({ text }); return; } catch { /* dibatalkan pengguna */ } }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Template narasi">
        {copies.map((c) => (
          <button key={c.id} role="tab" aria-selected={c.id === active} onClick={() => { setActive(c.id); setNote(null); }}
            className={`rounded-full px-3 py-1 text-sm ${c.id === active ? "bg-navy text-white" : "bg-white shadow-sm"}`}>
            {c.name}
          </button>
        ))}
      </div>
      <p className="text-xs opacity-60">Untuk {CHANNEL_LABEL[current.channel] ?? current.channel}</p>

      {current.missing.length > 0 && (
        <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900">Data berikut belum tersedia dan dikosongkan: {current.missing.join(", ")}.</p>
      )}

      <label htmlFor="copy-text" className="sr-only">Isi narasi</label>
      <textarea id="copy-text" rows={10} value={text} onChange={(e) => setEdited({ ...edited, [current.id]: e.target.value })}
        className="w-full rounded-md border border-gray-300 bg-white p-3 text-sm" />
      <p className="text-xs opacity-60">Anda boleh menyesuaikan kalimat pemasaran. Jangan mengubah harga, stok, atau janji promo: gunakan data resmi AZAM.</p>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={copy} className="rounded-lg bg-navy px-4 py-3 font-semibold text-white">Salin narasi</button>
        <button onClick={share} className="rounded-lg bg-gold px-4 py-3 font-semibold text-white">Bagikan</button>
      </div>
      {note && <p role="status" className="text-sm">{note}</p>}
      {edited[current.id] !== undefined && (
        <button onClick={() => { const { [current.id]: _, ...rest } = edited; setEdited(rest); }} className="text-xs text-navy underline">Kembalikan ke teks awal</button>
      )}
    </div>
  );
}
