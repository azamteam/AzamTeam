"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setProjectPublished } from "@/features/listings/actions";

export default function PublishBar({ projectId, name, published, warnings }: { projectId: string; name: string; published: boolean; warnings: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);

  function toggle() {
    if (published && !confirm(`Menyembunyikan "${name}" menghilangkan semua listingnya dari publik. Lanjutkan?`)) return;
    start(async () => {
      const r = await setProjectPublished({ projectId, published: !published });
      setMsg(r); if (r.ok) router.refresh();
    });
  }

  return (
    <section className="space-y-2 rounded-lg bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm">Status: <b className={published ? "text-green-700" : "text-amber-700"}>{published ? "Dipublikasikan" : "Belum dipublikasikan"}</b></p>
        <button disabled={pending} onClick={toggle} className={`rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 ${published ? "bg-offwhite" : "bg-navy text-white"}`}>
          {published ? "Sembunyikan" : "Publikasikan"}
        </button>
      </div>
      {warnings.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-xs text-amber-800">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      )}
      {msg && <p role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </section>
  );
}
