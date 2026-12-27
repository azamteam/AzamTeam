"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/media/compress";
import { bucketFor, publicMediaUrl, MEDIA_KINDS, KIND_LABEL, type MediaKind } from "@/lib/media/buckets";
import { registerMedia, deleteMedia, reorderMedia, setProjectCover, setMediaPublic, type Result } from "./actions";

export interface MediaItem { id: string; kind: MediaKind; storage_path: string; is_public: boolean; sort_order: number }

interface Props {
  scope: "project" | "type";
  ownerId: string;
  items: MediaItem[];
  coverPath?: string | null; // hanya untuk scope project
}

const ACCEPT: Record<MediaKind, string> = {
  photo: "image/jpeg,image/png,image/webp", siteplan: "image/jpeg,image/png,image/webp",
  video: "video/mp4", document: "application/pdf,image/jpeg,image/png,image/webp",
};
const MAX_MB: Record<MediaKind, number> = { photo: 20, siteplan: 20, video: 20, document: 10 };

export default function MediaManager({ scope, ownerId, items, coverPath }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kind, setKind] = useState<MediaKind>("photo");
  const [status, setStatus] = useState<string | null>(null);
  const [msg, setMsg] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const sorted = [...items].sort((a, b) => a.sort_order - b.sort_order);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMsg(null);
    const supabase = createClient();
    let done = 0; const errors: string[] = [];

    for (const original of Array.from(files)) {
      setStatus(`Mengunggah ${done + 1}/${files.length}…`);
      const file = kind === "photo" || kind === "siteplan" ? await compressImage(original) : original;
      if (file.size > MAX_MB[kind] * 1024 * 1024) { errors.push(`${original.name}: melebihi ${MAX_MB[kind]} MB`); continue; }

      const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
      const path = `${scope === "project" ? "projects" : "types"}/${ownerId}/${crypto.randomUUID()}.${ext}`;

      const up = await supabase.storage.from(bucketFor(kind)).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (up.error) { errors.push(`${original.name}: ${up.error.message}`); continue; }

      const r = await registerMedia({ scope, ownerId, kind, path });
      if (!r.ok) { errors.push(`${original.name}: ${r.message}`); continue; }
      done++;
    }
    setBusy(false); setStatus(null);
    setMsg(errors.length ? { ok: false, message: `${done} berhasil. Gagal:\n• ${errors.join("\n• ")}` } : { ok: true, message: `${done} file diunggah.` });
    router.refresh();
  }

  function run(fn: () => Promise<Result>) {
    start(async () => { const r = await fn(); setMsg(r); if (r.ok) router.refresh(); });
  }

  function move(index: number, dir: -1 | 1) {
    const ids = sorted.map((m) => m.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    run(() => reorderMedia({ ids }));
  }

  async function openDocument(path: string) {
    const { data } = await createClient().storage.from("media-private").createSignedUrl(path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
    else setMsg({ ok: false, message: "Tidak bisa membuka dokumen." });
  }

  return (
    <section className="space-y-3 rounded-lg bg-white p-3 shadow-sm">
      <h2 className="font-semibold">Media</h2>

      <div className="flex gap-2">
        <select value={kind} onChange={(e) => setKind(e.target.value as MediaKind)} className="rounded-md border border-gray-300 bg-white px-2 py-2 text-sm">
          {MEDIA_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
        <label className={`flex-1 cursor-pointer rounded-lg bg-navy px-3 py-2 text-center text-sm font-semibold text-white ${busy ? "opacity-50" : ""}`}>
          {busy ? status : "Pilih file…"}
          <input type="file" multiple hidden disabled={busy} accept={ACCEPT[kind]} onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
        </label>
      </div>
      <p className="text-xs opacity-60">
        Foto diperkecil otomatis (maks 1920 px) dan data lokasi GPS dibuang. Video MP4 maks 20 MB. Dokumen bersifat privat, hanya terlihat staf.
      </p>

      {msg && <p role="status" className={`whitespace-pre-line rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}

      <ul className="grid grid-cols-2 gap-2">
        {sorted.map((m, i) => {
          const isCover = scope === "project" && coverPath === m.storage_path;
          return (
            <li key={m.id} className="space-y-1 rounded-lg border p-2">
              <div className="relative aspect-video overflow-hidden rounded bg-offwhite">
                {m.kind === "photo" || m.kind === "siteplan" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={publicMediaUrl(m.storage_path)} alt={KIND_LABEL[m.kind]} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm opacity-70">{m.kind === "video" ? "🎬 Video" : "📄 Dokumen"}</div>
                )}
                {isCover && <span className="absolute left-1 top-1 rounded bg-gold px-1.5 py-0.5 text-[10px] font-semibold text-white">Sampul</span>}
                {!m.is_public && m.kind !== "document" && <span className="absolute right-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white">Tersembunyi</span>}
              </div>
              <p className="text-xs opacity-70">{KIND_LABEL[m.kind]}</p>
              <div className="flex flex-wrap gap-1 text-xs">
                <button disabled={pending || i === 0} onClick={() => move(i, -1)} className="rounded bg-offwhite px-2 py-1 disabled:opacity-30" aria-label="Naikkan">↑</button>
                <button disabled={pending || i === sorted.length - 1} onClick={() => move(i, 1)} className="rounded bg-offwhite px-2 py-1 disabled:opacity-30" aria-label="Turunkan">↓</button>
                {scope === "project" && m.kind === "photo" && !isCover && (
                  <button disabled={pending} onClick={() => run(() => setProjectCover({ projectId: ownerId, mediaId: m.id }))} className="rounded bg-offwhite px-2 py-1">Jadikan sampul</button>
                )}
                {m.kind === "document" && <button onClick={() => openDocument(m.storage_path)} className="rounded bg-offwhite px-2 py-1">Buka</button>}
                {m.kind !== "document" && (
                  <button disabled={pending} onClick={() => run(() => setMediaPublic({ id: m.id, isPublic: !m.is_public }))} className="rounded bg-offwhite px-2 py-1">
                    {m.is_public ? "Sembunyikan" : "Tampilkan"}
                  </button>
                )}
                <button disabled={pending} onClick={() => confirm("Hapus media ini permanen?") && run(() => deleteMedia({ id: m.id }))} className="rounded bg-red-50 px-2 py-1 text-red-800">Hapus</button>
              </div>
            </li>
          );
        })}
        {sorted.length === 0 && <li className="col-span-2 py-4 text-center text-sm opacity-60">Belum ada media.</li>}
      </ul>
    </section>
  );
}
