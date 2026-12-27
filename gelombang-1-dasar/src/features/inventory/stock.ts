export type SaleStatus = "available" | "booking" | "sold";
export type ConstructionStatus = "ready" | "indent" | "building";

export interface UnitLike {
  sale_status: SaleStatus;
  construction_status: ConstructionStatus;
}

export interface StockSummary {
  ready_available: number;
  indent_available: number;
  booking_count: number;
  sold_count: number;
  building_count: number;
}

/**
 * Aturan identik dengan view SQL inventory_summary / public_listings:
 *  - ready tersedia  = available + ready
 *  - indent tersedia = available + indent
 *  - booking         = booking (belum dianggap terjual)
 *  - terjual         = sold
 *  - pembangunan     = construction_status building (ditampilkan terpisah)
 * Dipakai untuk preview import Excel & pengujian. Sumber kebenaran tetap database.
 */
export function calcStock(units: UnitLike[]): StockSummary {
  const s: StockSummary = { ready_available: 0, indent_available: 0, booking_count: 0, sold_count: 0, building_count: 0 };
  for (const u of units) {
    if (u.sale_status === "available" && u.construction_status === "ready") s.ready_available++;
    if (u.sale_status === "available" && u.construction_status === "indent") s.indent_available++;
    if (u.sale_status === "booking") s.booking_count++;
    if (u.sale_status === "sold") s.sold_count++;
    if (u.construction_status === "building") s.building_count++;
  }
  return s;
}

/** Label singkat untuk badge listing. */
export function stockHeadline(s: StockSummary): { label: string; tone: "ok" | "warn" | "none" } {
  if (s.ready_available > 0) return { label: `Ready ${s.ready_available} unit`, tone: "ok" };
  if (s.indent_available > 0) return { label: `Indent ${s.indent_available} unit`, tone: "warn" };
  return { label: "Stok tidak tersedia, hubungi kami", tone: "none" };
}
