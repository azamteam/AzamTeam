/** Placeholder yang didukung renderCopy() (lihat features/copy-generator/render-template.ts). */
export const ALLOWED_PLACEHOLDERS = [
  "project_name", "city_name", "type_name", "land_area", "building_area",
  "bedrooms", "bathrooms", "price", "stock_note", "listing_url",
] as const;

export const CHANNELS = ["fb_ads", "wa_status", "instagram", "tiktok"] as const;

export const SAMPLE_FACTS = {
  project_name: "Contoh Residence", city_name: "Sragen", type_name: "30/60",
  land_area: 60, building_area: 30, bedrooms: 2, bathrooms: 1, price: 166_000_000,
  stock_note: "Ready 3 unit (update 8 Desember 2026)", listing_url: "https://contoh.id/r/ABC12345",
};
