import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import CopyButton from "@/components/shared/CopyButton";
import { LEAD_STATUS_LABEL, LEAD_STATUS_TONE, referralLink } from "@/features/partner/labels";
import { rupiah, tanggal } from "@/lib/format";

export default async function PartnerHome() {
  const { supabase, profile } = await requireRole(["partner"]);

  const [{ data: leads }, { data: comms }, { count: clicks }] = await Promise.all([
    supabase.from("my_leads").select("id, customer_name, lead_status, created_at, project_name, type_name").order("created_at", { ascending: false }),
    supabase.from("commissions").select("amount, status"),
    supabase.from("wa_clicks").select("id", { count: "exact", head: true }), // RLS: hanya klik atas nama partner ini
  ]);

  const all = leads ?? [];
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const thisMonth = all.filter((l) => new Date(l.created_at) >= monthStart).length;
  const count = (s: string) => all.filter((l) => l.lead_status === s).length;
  const sum = (s: string) => (comms ?? []).filter((c) => c.status === s).reduce((a, c) => a + Number(c.amount), 0);
  const link = referralLink(profile.referral_code);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Halo, {profile.full_name}</h1>

      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Link referral Anda</h2>
        <p className="break-all rounded-md bg-offwhite p-2 font-mono text-xs">{link}</p>
        <div className="flex items-center gap-3">
          <CopyButton text={link} label="Salin link" />
          <span className="text-xs opacity-60">Kode: <b>{profile.referral_code}</b> · berlaku 30 hari sejak diklik</span>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
        {([["Total lead", all.length], ["Bulan ini", thisMonth], ["Closing", count("closed_won")], ["Klik WhatsApp", clicks ?? 0]] as const).map(([l, n]) => (
          <div key={l} className="rounded-lg bg-white p-3 shadow-sm"><p className="text-2xl font-semibold text-navy">{n}</p><p className="text-xs opacity-70">{l}</p></div>
        ))}
      </section>

      <section className="rounded-lg bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Komisi</h2><Link href="/partner/komisi" className="text-sm text-navy underline">Rincian</Link></div>
        <dl className="grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-md bg-amber-50 p-2"><dt className="text-xs">Menunggu</dt><dd className="font-semibold">{rupiah(sum("pending"))}</dd></div>
          <div className="rounded-md bg-blue-50 p-2"><dt className="text-xs">Disetujui</dt><dd className="font-semibold">{rupiah(sum("approved"))}</dd></div>
          <div className="rounded-md bg-green-50 p-2"><dt className="text-xs">Dibayar</dt><dd className="font-semibold">{rupiah(sum("paid"))}</dd></div>
        </dl>
      </section>

      <section className="rounded-lg bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Lead terbaru</h2><Link href="/partner/leads" className="text-sm text-navy underline">Semua</Link></div>
        <ul className="divide-y text-sm">
          {all.slice(0, 5).map((l) => (
            <li key={l.id}>
              <Link href={`/partner/leads/${l.id}`} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0"><b className="block truncate">{l.customer_name}</b><span className="text-xs opacity-60">{l.project_name} · {tanggal(l.created_at)}</span></span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${LEAD_STATUS_TONE[l.lead_status]}`}>{LEAD_STATUS_LABEL[l.lead_status]}</span>
              </Link>
            </li>
          ))}
          {all.length === 0 && <li className="py-3 text-center opacity-60">Belum ada lead. Bagikan link referral atau catat lead dari katalog.</li>}
        </ul>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/partner/katalog" className="rounded-lg bg-navy px-4 py-3 text-center font-semibold text-white">Buka katalog</Link>
        <Link href="/partner/leads/new" className="rounded-lg bg-gold px-4 py-3 text-center font-semibold text-white">+ Catat lead</Link>
      </div>
    </div>
  );
}
