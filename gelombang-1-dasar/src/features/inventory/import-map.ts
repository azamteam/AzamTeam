import type { SaleStatus, ConstructionStatus } from "./stock";

export interface ImportRow {
  block: string;
  number: string;
  sale: SaleStatus;
  construction: ConstructionStatus;
  price?: number | null;
  notes?: string | null;
}

const norm = (s: unknown) => String(s ?? "").trim().toLowerCase();

export function mapSale(v: unknown): SaleStatus | null {
  switch (norm(v)) {
    case "available": case "belum terjual": case "tersedia": return "available";
    case "booking": return "booking";
    case "sold": case "terjual": return "sold";
    default: return null;
  }
}

export function mapConstruction(v: unknown): ConstructionStatus | null {
  switch (norm(v)) {
    case "ready": return "ready";
    case "indent": return "indent";
    case "building": case "pembangunan": case "dibangun": return "building";
    default: return null;
  }
}

const pick = (row: Record<string, unknown>, keys: string[]) => {
  for (const k of Object.keys(row)) if (keys.includes(norm(k))) return row[k];
  return undefined;
};

/** Kolom Excel: Blok | Nomor | Penjualan | Kondisi | Harga (opsional) | Catatan (opsional) */
export function parseRows(raw: Record<string, unknown>[]): { rows: ImportRow[]; errors: string[] } {
  const rows: ImportRow[] = [];
  const errors: string[] = [];
  raw.forEach((r, i) => {
    const line = i + 2; // baris 1 = header
    const block = String(pick(r, ["blok", "block"]) ?? "").trim();
    const number = String(pick(r, ["nomor", "number", "no"]) ?? "").trim();
    const sale = mapSale(pick(r, ["penjualan", "sale_status", "status"]));
    const construction = mapConstruction(pick(r, ["kondisi", "construction_status"]));
    const priceRaw = pick(r, ["harga", "price", "harga aktual"]);
    const price = priceRaw === undefined || priceRaw === "" ? null : Number(String(priceRaw).replace(/[^\d]/g, ""));

    if (!block || !number) return errors.push(`Baris ${line}: blok/nomor kosong`), undefined;
    if (!sale) return errors.push(`Baris ${line}: status penjualan tidak dikenali`), undefined;
    if (!construction) return errors.push(`Baris ${line}: kondisi tidak dikenali`), undefined;
    if (price !== null && (!Number.isFinite(price) || price <= 0)) return errors.push(`Baris ${line}: harga tidak valid`), undefined;
    rows.push({ block, number, sale, construction, price, notes: String(pick(r, ["catatan", "notes"]) ?? "").trim() || null });
  });
  return { rows, errors };
}
