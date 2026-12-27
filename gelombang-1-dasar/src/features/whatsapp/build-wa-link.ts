import { rupiah } from "@/lib/format";

export interface WaListing {
  listing_code: string;
  project_name: string;
  city_name: string;
  type_name: string;
  price: number | null;
  unit_code?: string | null;
}

/** Normalisasi ke format internasional tanpa '+': 0812... -> 62812... */
export function normalizeWaNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  return digits;
}

/** Pesan otomatis sesuai blueprint (kode listing, proyek, lokasi, tipe, harga). Hanya data dari database. */
export function buildWaMessage(l: WaListing): string {
  return [
    "Halo AZAM PROPERTY.",
    "",
    "Saya tertarik dengan properti berikut:",
    "",
    `Kode Listing: ${l.listing_code}`,
    ...(l.unit_code ? [`Unit: ${l.unit_code}`] : []),
    `Nama Proyek: ${l.project_name}`,
    `Lokasi: ${l.city_name}`,
    `Tipe: ${l.type_name}`,
    `Harga: ${rupiah(l.price)}`,
    "",
    "Mohon informasi:",
    "1. Ketersediaan unit terbaru.",
    "2. Rincian biaya pembelian.",
    "3. Simulasi KPR.",
    "4. Jadwal survey lokasi.",
    "",
    "Terima kasih.",
  ].join("\n");
}

export function buildWaLink(number: string, listing: WaListing): string {
  return `https://wa.me/${normalizeWaNumber(number)}?text=${encodeURIComponent(buildWaMessage(listing))}`;
}
