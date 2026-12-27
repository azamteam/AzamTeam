import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { COMMISSION_LABEL, COMMISSION_TONE } from "@/features/partner/labels";
import { rupiah, tanggal } from "@/lib/format";
import CommissionStatus from "./CommissionStatus";

type Rel<T> = T | T[] | null;
const STATUSES = ["pending", "approved", "paid", "cancelled"] as const;

export default async function AdminCommissions({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const { supabase, role } = await requireRole(["super_admin", "admin_marketing"]);

  const { data } = await supabase.from("commissions")
    .select("id, amount, status, created_at, lead_id, leads(customer_name), partner:profiles!partner_id(full_name)")
    .order("created_at", { ascending: false }).limit(200);
  const all = data ?? [];
  const shown = STATUSES.includes(status as (typeof STATUSES)[number]) ? all.filter((c) => c.status === status) : all;
  const sum = (s: string) => all.filter((c) => c.status === s).reduce((a, c) => a + Number(c.amount), 0);

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Komisi</h1>
      <section className="grid grid-cols-3 gap-2 text-center text-sm">
        {(["pending", "approved", "paid"] as const).map((s) => (
          <div key={s} className="rounded-lg bg-white p-3 shadow-sm"><p className="text-xs opacity-60">{COMMISSION_LABEL[s]}</p><b>{rupiah(sum(s))}</b></div>
        ))}
      </section>

      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/commissions" className={`rounded-full px-3 py-1 ${!status ? "bg-navy text-white" : "bg-white"}`}>Semua</Link>
        {STATUSES.map((s) => <Link key={s} href={`/admin/commissions?status=${s}`} className={`rounded-full px-3 py-1 ${status === s ? "bg-navy text-white" : "bg-white"}`}>{COMMISSION_LABEL[s]}</Link>)}
      </nav>

      <ul className="space-y-2">
        {shown.map((c) => (
          <li key={c.id} className="space-y-2 rounded-lg bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link href={`/admin/leads/${c.lead_id}`} className="block truncate font-semibold underline">{unwrap(c.leads as Rel<{ customer_name: string }>)?.customer_name ?? "Lead"}</Link>
                <p className="text-xs opacity-60">Mitra: {unwrap(c.partner as Rel<{ full_name: string | null }>)?.full_name ?? "-"} · {tanggal(c.created_at)}</p>
              </div>
              <div className="text-right"><p className="font-semibold">{rupiah(Number(c.amount))}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COMMISSION_TONE[c.status]}`}>{COMMISSION_LABEL[c.status]}</span></div>
            </div>
            {role === "super_admin" && <CommissionStatus id={c.id} current={c.status} />}
          </li>
        ))}
        {shown.length === 0 && <li className="rounded-lg bg-white p-6 text-center text-sm opacity-60">Belum ada komisi.</li>}
      </ul>
      {role !== "super_admin" && <p className="text-xs opacity-60">Hanya Super Admin yang dapat mengubah komisi.</p>}
    </div>
  );
}
