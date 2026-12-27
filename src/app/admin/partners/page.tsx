import { requireRole } from "@/lib/auth/require-role";
import { tanggal } from "@/lib/format";
import ActiveToggle from "./ActiveToggle";

export default async function AdminPartners() {
  const { supabase, role } = await requireRole(["super_admin", "admin_marketing"]);
  const [{ data: partners }, { data: leads }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, referral_code, is_active, created_at").eq("role_id", 3).order("created_at", { ascending: false }),
    supabase.from("leads").select("partner_id, lead_status").not("partner_id", "is", null),
  ]);

  const stats = new Map<string, { total: number; won: number }>();
  for (const l of leads ?? []) {
    const s = stats.get(l.partner_id as string) ?? { total: 0, won: 0 };
    s.total++; if (l.lead_status === "closed_won") s.won++;
    stats.set(l.partner_id as string, s);
  }
  const pending = (partners ?? []).filter((p) => !p.is_active);
  const active = (partners ?? []).filter((p) => p.is_active);

  const Row = ({ p }: { p: NonNullable<typeof partners>[number] }) => {
    const s = stats.get(p.id);
    return (
      <li className="space-y-2 rounded-lg bg-white p-3 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{p.full_name ?? "Tanpa nama"}</p>
            <p className="text-xs opacity-60">{p.phone ?? "-"} · Kode {p.referral_code} · Daftar {tanggal(p.created_at)}</p>
          </div>
          {p.is_active && <span className="shrink-0 text-right text-xs">{s?.total ?? 0} lead<br />{s?.won ?? 0} closing</span>}
        </div>
        {role === "super_admin" && <ActiveToggle userId={p.id} active={p.is_active} />}
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Mitra</h1>
      {pending.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-amber-800">Menunggu aktivasi ({pending.length})</h2>
          <ul className="space-y-2">{pending.map((p) => <Row key={p.id} p={p} />)}</ul>
        </section>
      )}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Aktif ({active.length})</h2>
        <ul className="space-y-2">{active.map((p) => <Row key={p.id} p={p} />)}</ul>
        {active.length === 0 && <p className="rounded-lg bg-white p-6 text-center text-sm opacity-60">Belum ada mitra aktif.</p>}
      </section>
      {role !== "super_admin" && <p className="text-xs opacity-60">Aktivasi akun hanya dapat dilakukan Super Admin.</p>}
    </div>
  );
}
