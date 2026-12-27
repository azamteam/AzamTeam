import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";

const TABLES = ["property_types", "units", "projects", "cities", "project_contacts", "project_assignments", "profiles", "app_settings"];
const SKIP = new Set(["updated_at", "created_at"]);
const short = (v: unknown) => { const s = v === null || v === undefined ? "∅" : typeof v === "object" ? JSON.stringify(v) : String(v); return s.length > 40 ? s.slice(0, 40) + "…" : s; };

function changes(action: string, o: Record<string, unknown> | null, n: Record<string, unknown> | null): string[] {
  if (action === "INSERT") return ["data baru dibuat"];
  if (action === "DELETE") return ["data dihapus"];
  const keys = new Set([...Object.keys(o ?? {}), ...Object.keys(n ?? {})]);
  return [...keys].filter((k) => !SKIP.has(k) && JSON.stringify(o?.[k]) !== JSON.stringify(n?.[k])).slice(0, 5).map((k) => `${k}: ${short(o?.[k])} → ${short(n?.[k])}`);
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const { table } = await searchParams;
  const { supabase } = await requireRole(["super_admin"]);

  let q = supabase.from("audit_logs").select("id, actor_id, table_name, action, old_data, new_data, created_at").order("created_at", { ascending: false }).limit(100);
  if (table && TABLES.includes(table)) q = q.eq("table_name", table);
  const { data } = await q;

  const ids = [...new Set((data ?? []).map((r) => r.actor_id).filter(Boolean))] as string[];
  const { data: actors } = ids.length ? await supabase.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
  const name = new Map((actors ?? []).map((a) => [a.id, a.full_name ?? "Tanpa nama"]));
  const fmt = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Audit log</h1>
      <nav className="flex flex-wrap gap-2 text-xs">
        <Link href="/admin/audit" className={`rounded-full px-3 py-1 ${!table ? "bg-navy text-white" : "bg-white"}`}>Semua</Link>
        {TABLES.map((t) => <Link key={t} href={`/admin/audit?table=${t}`} className={`rounded-full px-3 py-1 ${table === t ? "bg-navy text-white" : "bg-white"}`}>{t}</Link>)}
      </nav>
      <ul className="space-y-2">
        {(data ?? []).map((r) => (
          <li key={r.id} className="rounded-lg bg-white p-3 text-sm shadow-sm">
            <p className="text-xs opacity-60">{fmt.format(new Date(r.created_at))} · {r.actor_id ? name.get(r.actor_id) ?? "Pengguna" : "Sistem/SQL"}</p>
            <p><b>{r.action}</b> {r.table_name}</p>
            <ul className="mt-1 list-disc pl-5 text-xs opacity-80">
              {changes(r.action, r.old_data as Record<string, unknown> | null, r.new_data as Record<string, unknown> | null).map((c) => <li key={c}>{c}</li>)}
            </ul>
          </li>
        ))}
        {(data ?? []).length === 0 && <li className="rounded-lg bg-white p-6 text-center text-sm opacity-60">Belum ada catatan.</li>}
      </ul>
      <p className="text-xs opacity-60">100 catatan terbaru. Data lead sengaja tidak diaudit karena berisi data pribadi.</p>
    </div>
  );
}
