import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { LEAD_STATUSES, LEAD_STATUS_LABEL, LEAD_STATUS_TONE } from "@/features/partner/labels";
import { tanggal } from "@/lib/format";

type Rel<T> = T | T[] | null;

export default async function AdminLeads({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status, q } = await searchParams;
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);

  let query = supabase.from("leads")
    .select("id, customer_name, phone_number, lead_status, lead_source, created_at, property_types(listing_code, type_name, projects(name)), partner:profiles!partner_id(full_name), marketing:profiles!assigned_marketing_id(full_name)")
    .order("created_at", { ascending: false }).limit(150);
  if (status && (LEAD_STATUSES as readonly string[]).includes(status)) query = query.eq("lead_status", status);
  const term = (q ?? "").replace(/[^\p{L}\p{N}\s+]/gu, "").trim().slice(0, 40);
  if (term) query = query.or(`customer_name.ilike.%${term}%,phone_number.ilike.%${term}%`);
  const { data } = await query;

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Lead</h1>
      <form className="flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">Cari nama atau nomor</label>
        <input id="q" name="q" defaultValue={q ?? ""} placeholder="Cari nama atau nomor…" className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm" />
        {status && <input type="hidden" name="status" value={status} />}
        <button className="rounded-md bg-navy px-4 text-sm font-semibold text-white">Cari</button>
      </form>
      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/leads" className={`rounded-full px-3 py-1 ${!status ? "bg-navy text-white" : "bg-white"}`}>Semua</Link>
        {LEAD_STATUSES.map((s) => (
          <Link key={s} href={`/admin/leads?status=${s}`} className={`rounded-full px-3 py-1 ${status === s ? "bg-navy text-white" : "bg-white"}`}>{LEAD_STATUS_LABEL[s]}</Link>
        ))}
      </nav>

      <ul className="space-y-2">
        {(data ?? []).map((l) => {
          const pt = unwrap(l.property_types as Rel<{ listing_code: string; type_name: string; projects: Rel<{ name: string }> }>);
          const project = unwrap(pt?.projects as Rel<{ name: string }>);
          const partner = unwrap(l.partner as Rel<{ full_name: string | null }>);
          const marketing = unwrap(l.marketing as Rel<{ full_name: string | null }>);
          return (
            <li key={l.id}>
              <Link href={`/admin/leads/${l.id}`} className="block rounded-lg bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className="truncate font-semibold">{l.customer_name}</p><p className="text-xs opacity-60">{project?.name} · Tipe {pt?.type_name}</p></div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${LEAD_STATUS_TONE[l.lead_status]}`}>{LEAD_STATUS_LABEL[l.lead_status]}</span>
                </div>
                <p className="mt-1 text-xs opacity-60">
                  {tanggal(l.created_at)} · {partner ? `Mitra: ${partner.full_name}` : l.lead_source === "wa_click" ? "WhatsApp" : "Form web"} · {marketing ? `Marketing: ${marketing.full_name}` : "Belum ditugaskan"}
                </p>
              </Link>
            </li>
          );
        })}
        {(data ?? []).length === 0 && <li className="rounded-lg bg-white p-6 text-center text-sm opacity-60">Tidak ada lead.</li>}
      </ul>
    </div>
  );
}
