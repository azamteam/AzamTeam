"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setContentStatus, setProjectPublished, type Result } from "@/features/listings/actions";
import { STATUS_LABEL, type ContentStatus } from "@/features/listings/readiness";

const ACTION_LABEL: Record<ContentStatus, string> = {
  draft: "Kembalikan ke draft", pending: "Ajukan verifikasi", published: "Publikasikan",
  unpublished: "Turunkan dari publik", archived: "Arsipkan",
};

interface Props {
  typeId: string; status: ContentStatus; next: ContentStatus[];
  blockers: string[]; warnings: string[];
  projectId: string; projectName: string; projectPublished: boolean; publicUrl: string | null;
}

export default function StatusPanel(p: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);

  function run(fn: () => Promise<Result>) {
    start(async () => { const r = await fn(); setMsg(r); if (r.ok) router.refresh(); });
  }

  function change(s: ContentStatus) {
    if (s === "unpublished" && !confirm("Listing akan hilang dari website publik. Lanjutkan?")) return;
    run(() => setContentStatus({ typeId: p.typeId, status: s }));
  }

  function toggleProject() {
    const target = !p.projectPublished;
    if (!target && !confirm(`Menyembunyikan proyek "${p.projectName}" akan menghilangkan SEMUA listingnya dari publik. Lanjutkan?`)) return;
    run(() => setProjectPublished({ projectId: p.projectId, published: target }));
  }

  const showChecklist = p.status === "pending" || p.status === "unpublished" || p.status === "draft";

  return (
    <section className="space-y-3 rounded-lg bg-white p-3 shadow-sm">
      <p className="text-sm">Status: <b>{STATUS_LABEL[p.status]}</b></p>

      {showChecklist && p.blockers.length > 0 && (
        <div className="rounded-md bg-amber-50 p-3 text-sm">
          <p className="font-semibold">Syarat sebelum publikasi:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">{p.blockers.map((b) => <li key={b}>{b}</li>)}</ul>
        </div>
      )}
      {showChecklist && p.blockers.length === 0 && (
        <p className="rounded-md bg-green-50 p-3 text-sm text-green-900">✓ Semua syarat publikasi terpenuhi.</p>
      )}
      {p.warnings.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-xs text-amber-800">{p.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      )}

      {!p.projectPublished && p.projectId && (
        <p className="text-xs text-red-700">Proyek belum dipublikasikan, listing tidak akan tampil di publik.</p>
      )}

      <div className="flex flex-wrap gap-2">
        {p.next.map((s) => (
          <button key={s} disabled={pending || (s === "published" && p.blockers.length > 0)} onClick={() => change(s)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-40 ${s === "published" ? "bg-navy text-white" : "bg-offwhite"}`}>
            {ACTION_LABEL[s]}
          </button>
        ))}
        {p.projectId && (
          <button disabled={pending} onClick={toggleProject} className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40">
            {p.projectPublished ? "Sembunyikan proyek" : "Publikasikan proyek"}
          </button>
        )}
        {p.publicUrl && <Link href={p.publicUrl} target="_blank" className="rounded-lg px-3 py-2 text-sm text-navy underline">Lihat di website ↗</Link>}
      </div>

      {msg && <p role="status" className={`whitespace-pre-line rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </section>
  );
}
