import { rupiah } from "@/lib/format";

export interface CopyFacts {
  project_name: string;
  city_name: string;
  type_name: string;
  land_area: number | null;
  building_area: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  price: number | null;
  stock_note: string;
  listing_url: string;
}

/**
 * Isi template HANYA dari data terverifikasi di database. Placeholder tanpa data
 * dikosongkan dan dilaporkan di `missing`, bukan dikarang.
 */
export function renderCopy(template: string, f: CopyFacts): { text: string; missing: string[] } {
  const values: Record<string, string | null> = {
    project_name: f.project_name,
    city_name: f.city_name,
    type_name: f.type_name,
    land_area: f.land_area?.toString() ?? null,
    building_area: f.building_area?.toString() ?? null,
    bedrooms: f.bedrooms?.toString() ?? null,
    bathrooms: f.bathrooms?.toString() ?? null,
    price: f.price != null ? rupiah(f.price) : null,
    stock_note: f.stock_note,
    listing_url: f.listing_url,
  };
  const missing: string[] = [];
  const text = template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const v = values[key];
    if (v == null || v === "") {
      missing.push(key);
      return "";
    }
    return v;
  });
  return { text: text.replace(/\n{3,}/g, "\n\n").trim(), missing };
}
