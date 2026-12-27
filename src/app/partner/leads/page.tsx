import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { LEAD_STATUSES, LEAD_STATUS_LABEL, LEAD_STATUS_TONE } from "@/features/partner/labels";
import { tanggal } from "@/lib/format";

export default async function PartnerLeads({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const { supabase } = await requireRole(["partner"]);
  const { data } = await supabase.from("my_leads")
    .select("id, customer_name, lead_status, created_at, project_name, type_name, lead_source").order("created_at", { ascending: false });
  const all = data ?? [];
  const shown = status ? all.filter((l) => l.lead_status === status) : all;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Lead saya</h1>
        <Link href="/partner/leads/new" className="rounded-lg bg-navy px-3 py-2 text-sm font-semibold text-white">+ Lead</Link>
      </div>

      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href="/partner/leads" className={`rounded-full px-3 py-1 ${!status ? "bg-navy text-white" : "bg-white"}`}>Semua ({all.length})</Link>
        {LEAD_STATUSES.map((s) => (
          <Link key={s} href={`/partner/leads?status=${s}`} className={`rounded-full px-3 py-1 ${status === s ? "bg-navy text-white" : "bg-white"}`}>
            {LEAD_STATUS_LABEL[s]} ({all.filter((l) => l.lead_status === s).length})
          </Link>
        ))}
      </nav>

      <ul className="space-y-2">
        {shown.map((l) => (
          <li key={l.id}>
            <Link href={`/partner/leads/${l.id}`} className="block rounded-lg bg-white p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><p className="truncate font-semibold">{l.customer_name}</p><p className="text-xs opacity-60">{l.project_name} · Tipe {l.type_name}</p></div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${LEAD_STATUS_TONE[l.lead_status]}`}>{LEAD_STATUS_LABEL[l.lead_status]}</span>
              </div>
              <p className="mt-1 text-xs opacity-60">{tanggal(l.created_at)} · {l.lead_source === "partner" ? "Dicatat partner" : "Dari link referral"}</p>
            </Link>
          </li>
        ))}
        {shown.length === 0 && <li className="rounded-lg bg-white p-6 text-center text-sm opacity-60">Belum ada lead.</li>}
      </ul>
    </div>
  );
}
