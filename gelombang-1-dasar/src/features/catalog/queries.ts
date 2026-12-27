import { createAnonClient } from "@/lib/supabase/anon";
import type { SaleStatus, ConstructionStatus } from "@/features/inventory/stock";

export interface PublicCity {
  id: string; name: string; slug: string; province: string | null; description: string | null;
  cover_image: string | null; project_count: number; active_listing_count: number;
}
export interface PublicProject {
  id: string; name: string; slug: string; address: string | null; latitude: number | null; longitude: number | null;
  description: string | null; project_status: string; cover_image: string | null;
  city_slug: string; city_name: string; district_name: string | null; village_name: string | null;
  developer_name: string | null; developer_description: string | null;
}
export interface PublicListing {
  id: string; listing_code: string; type_name: string;
  land_area: number | null; building_area: number | null; bedrooms: number | null; bathrooms: number | null;
  electricity: string | null; water_source: string | null;
  specifications: string | null; legal_information: string | null; payment_methods: string | null; description: string | null;
  base_price: number; booking_fee: number | null;
  project_id: string; project_name: string; project_slug: string; city_slug: string; city_name: string;
  ready_available: number; indent_available: number; booking_count: number; sold_count: number; building_count: number;
  min_available_price: number | null; stock_verified_at: string | null; price_verified_at: string | null;
}
export interface PublicUnit {
  id: string; unit_code: string; block_number: string | null;
  sale_status: SaleStatus; construction_status: ConstructionStatus; price: number;
}
export interface PublicMedia { id: string; kind: string; storage_path: string; sort_order: number; project_id?: string | null; property_type_id?: string | null }
export type ListingWithCover = PublicListing & { cover: string | null };
export type ProjectCardData = PublicProject & { price_from: number | null; listing_count: number };

const db = () => createAnonClient();
export const listingPrice = (l: Pick<PublicListing, "min_available_price" | "base_price">) => l.min_available_price ?? l.base_price;

// ---------- Kota ----------
export async function getCities(): Promise<PublicCity[]> {
  const { data } = await db().from("public_cities").select("*").order("name");
  return (data as PublicCity[]) ?? [];
}
export async function getCity(slug: string): Promise<PublicCity | null> {
  const { data } = await db().from("public_cities").select("*").eq("slug", slug).maybeSingle();
  return (data as PublicCity) ?? null;
}

// ---------- Proyek ----------
export async function getProject(slug: string): Promise<PublicProject | null> {
  const { data } = await db().from("public_projects").select("*").eq("slug", slug).maybeSingle();
  return (data as PublicProject) ?? null;
}

/** Proyek + harga mulai + jumlah listing (digabung di sisi aplikasi). */
export async function getProjectCards(citySlug?: string, limit?: number): Promise<ProjectCardData[]> {
  let q = db().from("public_projects").select("*").order("name");
  if (citySlug) q = q.eq("city_slug", citySlug);
  if (limit) q = q.limit(limit);
  const projects = ((await q).data as PublicProject[]) ?? [];
  if (!projects.length) return [];

  const { data } = await db().from("public_listings").select("project_id, base_price, min_available_price")
    .in("project_id", projects.map((p) => p.id));
  const stats = new Map<string, { min: number; n: number }>();
  for (const l of (data as Pick<PublicListing, "project_id" | "base_price" | "min_available_price">[]) ?? []) {
    const price = listingPrice(l);
    const s = stats.get(l.project_id);
    stats.set(l.project_id, { min: s ? Math.min(s.min, price) : price, n: (s?.n ?? 0) + 1 });
  }
  return projects.map((p) => ({ ...p, price_from: stats.get(p.id)?.min ?? null, listing_count: stats.get(p.id)?.n ?? 0 }));
}

// ---------- Listing ----------
async function withCovers(listings: PublicListing[]): Promise<ListingWithCover[]> {
  if (!listings.length) return [];
  const [{ data: media }, { data: projects }] = await Promise.all([
    db().from("public_media").select("property_type_id, storage_path, sort_order").eq("kind", "photo")
      .in("property_type_id", listings.map((l) => l.id)).order("sort_order"),
    db().from("public_projects").select("id, cover_image").in("id", [...new Set(listings.map((l) => l.project_id))]),
  ]);
  const own = new Map<string, string>();
  for (const m of media ?? []) if (!own.has(m.property_type_id)) own.set(m.property_type_id, m.storage_path);
  const proj = new Map((projects ?? []).map((p) => [p.id, p.cover_image as string | null]));
  return listings.map((l) => ({ ...l, cover: own.get(l.id) ?? proj.get(l.project_id) ?? null }));
}

export async function getListing(code: string): Promise<PublicListing | null> {
  const { data } = await db().from("public_listings").select("*").eq("listing_code", code.toUpperCase()).maybeSingle();
  return (data as PublicListing) ?? null;
}
export async function getLatestListings(limit = 6): Promise<ListingWithCover[]> {
  const { data } = await db().from("public_listings").select("*").order("updated_at", { ascending: false }).limit(limit);
  return withCovers((data as PublicListing[]) ?? []);
}
export async function getListingsByProject(projectId: string): Promise<ListingWithCover[]> {
  const { data } = await db().from("public_listings").select("*").eq("project_id", projectId).order("base_price");
  return withCovers((data as PublicListing[]) ?? []);
}
export async function getListingsByCity(citySlug: string): Promise<ListingWithCover[]> {
  const { data } = await db().from("public_listings").select("*").eq("city_slug", citySlug).order("base_price");
  return withCovers((data as PublicListing[]) ?? []);
}

export async function searchListings(opts: { q?: string; city?: string; maxPrice?: number }): Promise<ListingWithCover[]> {
  let query = db().from("public_listings").select("*").order("base_price").limit(40);
  const q = (opts.q ?? "").replace(/[^\p{L}\p{N}\s\-/]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  if (q) query = query.or(`project_name.ilike.%${q}%,city_name.ilike.%${q}%,type_name.ilike.%${q}%`);
  if (opts.city) query = query.eq("city_slug", opts.city);
  if (opts.maxPrice) query = query.lte("base_price", opts.maxPrice);
  return withCovers(((await query).data as PublicListing[]) ?? []);
}

export async function getListingUnits(listingId: string): Promise<PublicUnit[]> {
  const { data } = await db().from("public_units")
    .select("id, unit_code, block_number, sale_status, construction_status, price")
    .eq("property_type_id", listingId).order("unit_code");
  return (data as PublicUnit[]) ?? [];
}

// ---------- Media & kontak ----------
export async function getProjectPhotos(projectId: string): Promise<string[]> {
  const { data } = await db().from("public_media").select("storage_path").eq("project_id", projectId)
    .in("kind", ["photo", "siteplan"]).order("sort_order");
  return (data ?? []).map((m) => m.storage_path as string);
}
export async function getListingPhotos(listingId: string, projectId: string): Promise<string[]> {
  const [own, shared] = await Promise.all([
    db().from("public_media").select("storage_path").eq("property_type_id", listingId).in("kind", ["photo", "siteplan"]).order("sort_order"),
    db().from("public_media").select("storage_path").eq("project_id", projectId).eq("kind", "photo").order("sort_order").limit(6),
  ]);
  return [...(own.data ?? []), ...(shared.data ?? [])].map((m) => m.storage_path as string);
}

/** Nomor WA hasil routing di database: marketing aktif, kalau tidak ada -> pusat. */
export async function getWaNumber(listingId: string): Promise<string | null> {
  const { data } = await db().rpc("resolve_wa_number", { p_listing: listingId });
  return (data as string | null) ?? null;
}
export async function getCentralWhatsapp(): Promise<string | null> {
  const { data } = await db().rpc("get_central_whatsapp");
  return (data as string | null) ?? null;
}

// ===== Tambahan untuk beranda, proyek, dan pencarian =====
export async function getProjectsByCity(citySlug: string): Promise<PublicProject[]> {
  const { data } = await db().from("public_projects").select("*").eq("city_slug", citySlug).order("name");
  return (data as PublicProject[]) ?? [];
}
export async function getAllProjects(): Promise<PublicProject[]> {
  const { data } = await db().from("public_projects").select("*").order("name");
  return (data as PublicProject[]) ?? [];
}
/** Harga mulai per proyek (untuk kartu proyek). */
export async function getMinPriceByProject(): Promise<Map<string, number>> {
  const { data } = await db().from("public_listings").select("project_id, base_price, min_available_price");
  const m = new Map<string, number>();
  for (const r of (data ?? []) as { project_id: string; base_price: number; min_available_price: number | null }[]) {
    const p = r.min_available_price ?? r.base_price;
    m.set(r.project_id, Math.min(m.get(r.project_id) ?? Infinity, p));
  }
  return m;
}
export async function getCoverByProject(): Promise<Map<string, string | null>> {
  const { data } = await db().from("public_projects").select("id, cover_image");
  return new Map(((data ?? []) as { id: string; cover_image: string | null }[]).map((r) => [r.id, r.cover_image]));
}
export async function searchProjects(q: string): Promise<PublicProject[]> {
  const s = q.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().slice(0, 60);
  if (!s) return [];
  const { data } = await db().from("public_projects").select("*")
    .or(`name.ilike.%${s}%,city_name.ilike.%${s}%,district_name.ilike.%${s}%,address.ilike.%${s}%`).order("name").limit(30);
  return (data as PublicProject[]) ?? [];
}
export async function getMedia(by: { projectId?: string; typeId?: string }): Promise<PublicMedia[]> {
  let q = db().from("public_media").select("*").order("sort_order");
  if (by.projectId) q = q.eq("project_id", by.projectId);
  if (by.typeId) q = q.eq("property_type_id", by.typeId);
  const { data } = await q;
  return (data as PublicMedia[]) ?? [];
}
export const getCentralWa = getCentralWhatsapp;
