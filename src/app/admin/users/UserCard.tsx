"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setUserActive, setUserRole, setAssignments, type Result } from "@/features/users/actions";

const ROLES = [{ id: 1, label: "Super Admin" }, { id: 2, label: "Admin Marketing" }, { id: 3, label: "Partner" }];

interface Props {
  me: boolean;
  profile: { id: string; full_name: string | null; phone: string | null; role_id: number; is_active: boolean };
  projects: { id: string; name: string }[];
  assigned: string[];
}

export default function UserCard({ me, profile: p, projects, assigned }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set(assigned));

  const run = (fn: () => Promise<Result>) => start(async () => { const r = await fn(); setMsg(r); if (r.ok) router.refresh(); });
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <li className="space-y-2 rounded-lg bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0"><p className="truncate font-semibold">{p.full_name ?? "Tanpa nama"}{me && " (Anda)"}</p><p className="text-xs opacity-60">{p.phone ?? "-"}</p></div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${p.is_active ? "bg-green-100 text-green-800" : "bg-gray-200"}`}>{p.is_active ? "Aktif" : "Nonaktif"}</span>
      </div>

      {!me && (
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="Role" defaultValue={p.role_id} disabled={pending} className="rounded-md border border-gray-300 bg-white px-2 py-2 text-sm"
            onChange={(e) => confirm("Ubah role pengguna ini?") ? run(() => setUserRole({ userId: p.id, roleId: Number(e.target.value) })) : (e.target.value = String(p.role_id))}>
            {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
          <button disabled={pending} onClick={() => run(() => setUserActive({ userId: p.id, active: !p.is_active }))} className="rounded-md bg-offwhite px-3 py-2 text-sm font-semibold disabled:opacity-50">
            {p.is_active ? "Nonaktifkan" : "Aktifkan"}
          </button>
        </div>
      )}

      {p.role_id === 2 && (
        <fieldset className="space-y-1 rounded-md bg-offwhite p-2">
          <legend className="px-1 text-xs font-semibold">Proyek yang ditugaskan</legend>
          {projects.map((pr) => (
            <label key={pr.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sel.has(pr.id)} onChange={() => toggle(pr.id)} /> {pr.name}</label>
          ))}
          {projects.length === 0 && <p className="text-xs opacity-60">Belum ada proyek.</p>}
          <button disabled={pending} onClick={() => run(() => setAssignments({ userId: p.id, projectIds: [...sel] }))} className="mt-1 w-full rounded-md bg-navy px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Simpan penugasan</button>
        </fieldset>
      )}
      {msg && <p role="status" className={`rounded-md p-2 text-xs ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </li>
  );
}
