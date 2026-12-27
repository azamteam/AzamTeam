import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { rupiah } from "@/lib/format";

type Rel<T> = T | T[] | null;
type Props = { params: Promise<{ typeId: string }>; searchParams: Promise<{ tab?: string; unit?: string; limit?: string }> };

const SALE: Record<string, string> = { available: "Tersedia", booking: "Booking", sold: "Terjual" };
const CONS: Record<string, string> = { ready: "Ready", indent: "Indent", building: "Pembangunan" };
const fmt = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const STEP = 50, MAX = 300;

export default async function UnitHistory({ params, searchParams }: Props) {
  const { typeId } = await params;
  const sp = await searchParams;
  const tab = sp.tab === "harga" ? "harga" : "status";
  const unitFilter = /^[0-9a-f-]{36}$/i.test(sp.unit ?? "") ? sp.unit! : "";
  const limit = Math.min(Math.max(Number(sp.limit) || STEP, STEP), MAX);

  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);

  const { data: type } = await supabase.from("property_types")
    .select("id, listing_code, type_name, projects(name)").eq("id", typeId).maybeSingle();
  if (!type) notFound();
  const project = unwrap(type.projects as Rel<{ name: string }>);

  const { data: units } = await supabase.from("units").select("id, unit_code").eq("property_type_id", typeId).order("unit_code");

  // RLS membatasi riwayat ke proyek yang boleh diakses pengguna; di luar itu hasilnya kosong
  let statusQ = supabase.from("unit_status_history")
    .select("id, unit_id, old_sale_status, new_sale_status, old_construction_status, new_construction_status, changed_by, changed_at, units!inner(unit_code, property_type_id)")
    .eq("units.property_type_id", typeId).order("changed_at", { ascending: false }).limit(limit);
  let priceQ = supabase.from("pricing_history")
    .select("id, unit_id, old_price, new_price, changed_by, changed_at, units(unit_code)")
    .eq("property_type_id", typeId).order("changed_at", { ascending: false }).limit(limit);
  if (unitFilter) { statusQ = statusQ.eq("unit_id", unitFilter); priceQ = priceQ.eq("unit_id", unitFilter); }

  // Hanya satu kueri yang dijalankan sesuai tab aktif
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Row = Record<string, any>;
  const result = tab === "status" ? await statusQ : await priceQ;
  const rows = (result.data ?? []) as Row[];
  const statusRows = tab === "status" ? rows : [];
  const priceRows = tab === "harga" ? rows : [];

  const actorIds = [...new Set(rows.map((r) => r.changed_by as string | null).filter(Boolean))] as string[];
  const { data: actors } = actorIds.length ? await supabase.from("profiles").select("id, full_name").in("id", actorIds) : { data: [] };
  const who = (id: string | null) => (id ? (actors ?? []).find((a) => a.id === id)?.full_name ?? "Pengguna" : "Sistem/SQL");

  const base = `/admin/inventory/${typeId}/riwayat`;
  const qs = (o: Record<string, string>) => `${base}?${new URLSearchParams({ ...(unitFilter ? { unit: unitFilter } : {}), ...o })}`;

  return (
    <div className="space-y-4">
      <Link href={`/admin/inventory/${typeId}`} className="text-sm text-navy underline">← Inventaris</Link>
      <header>
        <h1 className="text-xl font-semibold">Riwayat perubahan</h1>
        <p className="text-xs opacity-60">{project?.name} · Tipe {type.type_name} · {type.listing_code}</p>
      </header>

      <nav className="flex gap-2 text-sm">
        <Link href={qs({ tab: "status" })} className={`rounded-full px-3 py-1 ${tab === "status" ? "bg-navy text-white" : "bg-white"}`}>Status unit</Link>
        <Link href={qs({ tab: "harga" })} className={`rounded-full px-3 py-1 ${tab === "harga" ? "bg-navy text-white" : "bg-white"}`}>Harga</Link>
      </nav>

      <form className="flex gap-2">
        <input type="hidden" name="tab" value={tab} />
        <label htmlFor="unit" className="sr-only">Filter unit</label>
        <select id="unit" name="unit" defaultValue={unitFilter} className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm">
          <option value="">Semua unit</option>
          {(units ?? []).map((u) => <option key={u.id} value={u.id}>{u.unit_code}</option>)}
        </select>
        <button className="rounded-md bg-navy px-4 text-sm font-semibold text-white">Terapkan</button>
      </form>

      <ul className="space-y-2">
        {statusRows.map((r) => {
          const code = unwrap(r.units as Rel<{ unit_code: string }>)?.unit_code ?? "-";
          const created = r.old_sale_status === null && r.old_construction_status === null;
          const parts: string[] = [];
          if (created) parts.push(`Unit dibuat: ${SALE[r.new_sale_status]} · ${CONS[r.new_construction_status]}`);
          else {
            if (r.old_sale_status !== r.new_sale_status) parts.push(`Penjualan: ${SALE[r.old_sale_status]} → ${SALE[r.new_sale_status]}`);
            if (r.old_construction_status !== r.new_construction_status) parts.push(`Kondisi: ${CONS[r.old_construction_status]} → ${CONS[r.new_construction_status]}`);
          }
          return (
            <li key={r.id} className="rounded-lg bg-white p-3 text-sm shadow-sm">
              <p className="text-xs opacity-60">{fmt.format(new Date(r.changed_at))} · {who(r.changed_by)}</p>
              <p><b>{code}</b></p>
              {parts.map((t) => <p key={t} className="text-xs">{t}</p>)}
            </li>
          );
        })}

        {priceRows.map((r) => {
          const code = unwrap(r.units as Rel<{ unit_code: string }>)?.unit_code;
          const oldLabel = r.old_price == null ? (code ? "harga acuan" : "-") : rupiah(Number(r.old_price));
          const newLabel = r.new_price == null ? "harga acuan" : rupiah(Number(r.new_price));
          return (
            <li key={r.id} className="rounded-lg bg-white p-3 text-sm shadow-sm">
              <p className="text-xs opacity-60">{fmt.format(new Date(r.changed_at))} · {who(r.changed_by)}</p>
              <p><b>{code ?? "Harga acuan tipe"}</b></p>
              <p className="text-xs">{oldLabel} → {newLabel}</p>
            </li>
          );
        })}

        {rows.length === 0 && <li className="rounded-lg bg-white p-6 text-center text-sm opacity-60">Belum ada riwayat (atau di luar proyek yang ditugaskan kepada Anda).</li>}
      </ul>

      {rows.length >= limit && limit < MAX && (
        <Link href={qs({ tab, limit: String(limit + STEP) })} className="block rounded-lg bg-white p-3 text-center text-sm font-semibold text-navy shadow-sm">Tampilkan lebih banyak</Link>
      )}
      {rows.length >= limit && limit >= MAX && <p className="text-center text-xs opacity-60">Menampilkan {MAX} catatan terbaru. Untuk yang lebih lama, gunakan Audit log atau query SQL.</p>}
    </div>
  );
}
