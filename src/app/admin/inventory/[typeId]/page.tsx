import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { calcStock, type SaleStatus, type ConstructionStatus } from "@/features/inventory/stock";
import { unwrap } from "@/lib/unwrap";
import { tanggal } from "@/lib/format";
import UnitsManager from "./UnitsManager";

type Props = { params: Promise<{ typeId: string }>; searchParams: Promise<{ block?: string }> };

export interface UnitRow {
  id: string; unit_code: string; block_number: string | null;
  sale_status: SaleStatus; construction_status: ConstructionStatus;
  actual_price: number | null; last_verified_at: string | null;
}

export default async function InventoryDetail({ params, searchParams }: Props) {
  const { typeId } = await params;
  const { block } = await searchParams;
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);

  const { data: type } = await supabase.from("property_types")
    .select("id, listing_code, type_name, base_price, stock_verified_at, projects(name)")
    .eq("id", typeId).maybeSingle();
  if (!type) notFound();

  const { data } = await supabase.from("units")
    .select("id, unit_code, block_number, sale_status, construction_status, actual_price, last_verified_at")
    .eq("property_type_id", typeId).order("unit_code");
  const all = (data ?? []) as UnitRow[];

  const blocks = [...new Set(all.map((u) => u.block_number).filter(Boolean))] as string[];
  const shown = block ? all.filter((u) => u.block_number === block) : all;
  const stock = calcStock(all);
  const project = unwrap(type.projects as { name: string } | { name: string }[] | null);

  return (
    <div className="space-y-4">
      <Link href="/admin/inventory" className="text-sm text-navy underline">← Semua listing</Link>
      <header>
        <h1 className="text-xl font-semibold">{project?.name} · Tipe {type.type_name}</h1>
        <p className="text-xs opacity-60">{type.listing_code} · Stok terakhir diverifikasi: {tanggal(type.stock_verified_at)}</p>
        <Link href={`/admin/inventory/${typeId}/riwayat`} className="mt-1 inline-block text-sm text-navy underline">Riwayat perubahan stok &amp; harga →</Link>
      </header>

      <section className="grid grid-cols-4 gap-2 text-center text-xs">
        {[["Ready", stock.ready_available], ["Indent", stock.indent_available], ["Booking", stock.booking_count], ["Terjual", stock.sold_count]].map(([l, n]) => (
          <div key={l as string} className="rounded-lg bg-white p-2 shadow-sm"><p className="text-lg font-semibold">{n}</p>{l}</div>
        ))}
      </section>
      {stock.building_count > 0 && <p className="text-xs opacity-70">{stock.building_count} unit tahap pembangunan (terpisah dari stok tersedia).</p>}

      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href={`/admin/inventory/${typeId}`} className={`rounded-full px-3 py-1 ${!block ? "bg-navy text-white" : "bg-white"}`}>Semua</Link>
        {blocks.map((b) => (
          <Link key={b} href={`/admin/inventory/${typeId}?block=${encodeURIComponent(b)}`}
            className={`rounded-full px-3 py-1 ${block === b ? "bg-navy text-white" : "bg-white"}`}>Blok {b}</Link>
        ))}
      </nav>

      <UnitsManager typeId={typeId} basePrice={type.base_price} units={shown} />
    </div>
  );
}
