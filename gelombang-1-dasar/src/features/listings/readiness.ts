export const CONTENT_STATUSES = ["draft", "pending", "published", "unpublished", "archived"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const STATUS_LABEL: Record<ContentStatus, string> = {
  draft: "Draft",
  pending: "Menunggu verifikasi",
  published: "Published",
  unpublished: "Unpublished",
  archived: "Archived",
};

/** Alur status konten. Draft tidak bisa langsung published: harus lewat verifikasi. */
export const TRANSITIONS: Record<ContentStatus, ContentStatus[]> = {
  draft: ["pending"],
  pending: ["published", "draft"],
  published: ["unpublished"],
  unpublished: ["published", "draft", "archived"],
  archived: ["draft"],
};

export interface ReadinessInput {
  type: {
    land_area: number | null; building_area: number | null;
    bedrooms: number | null; bathrooms: number | null;
    legal_information: string | null; data_owner_id: string | null; data_source: string | null;
    price_verified_at: string | null; stock_verified_at: string | null;
  };
  project: { is_published: boolean } | null;
  city: { is_active: boolean } | null;
  unitCount: number;
}

export const PRICE_STALE_DAYS = 30;
export const STOCK_STALE_DAYS = 7;

export function daysSince(date: string | null, now = Date.now()): number | null {
  return date ? Math.floor((now - new Date(date).getTime()) / 86_400_000) : null;
}

/** blockers = menghalangi publikasi (juga dijaga trigger database); warnings = hanya peringatan. */
export function checkReadiness({ type: t, project, city, unitCount }: ReadinessInput) {
  const blockers: string[] = [];
  const warnings: string[] = [];

  if (!project?.is_published) blockers.push("Proyek belum dipublikasikan");
  if (!city?.is_active) blockers.push("Kota tidak aktif");
  if (t.land_area == null || t.building_area == null) blockers.push("Luas tanah dan bangunan wajib diisi");
  if (t.bedrooms == null || t.bathrooms == null) blockers.push("Jumlah kamar tidur dan kamar mandi wajib diisi");
  if (!t.legal_information?.trim()) blockers.push("Informasi legalitas wajib diisi (tulis apa adanya, termasuk jika belum terverifikasi independen)");
  if (!t.data_owner_id) blockers.push("Penanggung jawab data belum dipilih");
  if (!t.data_source?.trim()) blockers.push("Sumber informasi belum diisi");
  if (!t.price_verified_at) blockers.push("Harga belum diverifikasi");
  if (!t.stock_verified_at) blockers.push("Stok belum diverifikasi");
  if (unitCount === 0) blockers.push("Belum ada unit di inventaris");

  const pd = daysSince(t.price_verified_at);
  if (pd !== null && pd > PRICE_STALE_DAYS) warnings.push(`Harga terakhir diverifikasi ${pd} hari lalu`);
  const sd = daysSince(t.stock_verified_at);
  if (sd !== null && sd > STOCK_STALE_DAYS) warnings.push(`Stok terakhir diverifikasi ${sd} hari lalu`);

  return { blockers, warnings };
}
