import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { COMMISSION_LABEL, COMMISSION_TONE } from "@/features/partner/labels";
import { rupiah, tanggal } from "@/lib/format";

export default async function Commissions() {
  const { supabase } = await requireRole(["partner"]);
  // RLS: komisi milik sendiri; embed leads hanya terbaca untuk lead sendiri
  const { data } = await supabase.from("commissions")
    .select("id, amount, status, created_at, leads(customer_name)").order("created_at", { ascending: false });
  const rows = data ?? [];
  const sum = (s: string) => rows.filter((r) => r.status === s).reduce((a, r) => a + Number(r.amount), 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Komisi &amp; transaksi</h1>

      <section className="grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-lg bg-white p-3 shadow-sm"><p className="text-xs opacity-60">Menunggu</p><b>{rupiah(sum("pending"))}</b></div>
        <div className="rounded-lg bg-white p-3 shadow-sm"><p className="text-xs opacity-60">Disetujui</p><b>{rupiah(sum("approved"))}</b></div>
        <div className="rounded-lg bg-white p-3 shadow-sm"><p className="text-xs opacity-60">Dibayar</p><b>{rupiah(sum("paid"))}</b></div>
      </section>

      <ul className="space-y-2">
        {rows.map((r) => {
          const lead = unwrap(r.leads as { customer_name: string } | { customer_name: string }[] | null);
          return (
            <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg bg-white p-3 shadow-sm">
              <div className="min-w-0"><p className="truncate font-semibold">{lead?.customer_name ?? "Lead"}</p><p className="text-xs opacity-60">{tanggal(r.created_at)}</p></div>
              <div className="text-right"><p className="font-semibold">{rupiah(Number(r.amount))}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COMMISSION_TONE[r.status]}`}>{COMMISSION_LABEL[r.status]}</span></div>
            </li>
          );
        })}
        {rows.length === 0 && <li className="rounded-lg bg-white p-6 text-center text-sm opacity-60">Belum ada catatan komisi. Komisi dicatat admin AZAM setelah transaksi terjadi.</li>}
      </ul>
      <p className="text-xs opacity-60">Nilai dan status komisi dikelola oleh admin AZAM sesuai perjanjian kemitraan.</p>
    </div>
  );
}
