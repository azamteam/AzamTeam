"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { CONTENT_STATUSES, TRANSITIONS, checkReadiness, type ContentStatus } from "./readiness";

export type Result = { ok: boolean; message: string; id?: string };
const ok = (message: string, id?: string): Result => ({ ok: true, message, id });
const fail = (message: string): Result => ({ ok: false, message });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
const blank = (s?: string | null) => (s?.trim() ? s.trim() : null);

function dbError(e: { code?: string; message: string }): Result {
  if (e.code === "23505") return fail("Kode listing sudah dipakai.");
  if (e.code === "42501" || /row-level security/i.test(e.message)) return fail("Anda tidak punya akses ke proyek ini.");
  return fail(e.message); // termasuk pesan trigger guard_publish
}

const num = z.number().int().min(0).max(100_000).nullish();
const txt = (max: number) => z.string().max(max).nullish();

const listingInput = z.object({
  id: z.string().uuid().optional(),
  projectId: z.string().uuid(),
  listingCode: z.string().trim().toUpperCase().max(40)
    .regex(/^[A-Z0-9]+(-[A-Z0-9]+)+$/, "Format kode listing contoh: SRG-PK1-03060"),
  typeName: z.string().trim().min(1, "Nama tipe wajib diisi").max(30),
  landArea: num, buildingArea: num, bedrooms: num, bathrooms: num,
  electricity: txt(50), waterSource: txt(50),
  specifications: txt(5000), legalInformation: txt(3000), paymentMethods: txt(1000), description: txt(5000),
  basePrice: z.number().int().min(1, "Harga wajib diisi").max(100_000_000_000),
  bookingFee: z.number().int().min(0).nullish(),
  dataOwnerId: z.string().uuid().nullish(),
  dataSource: txt(300),
  verifyPrice: z.boolean().default(false),
});

export async function saveListing(input: unknown): Promise<Result> {
  const p = listingInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Data tidak valid.");
  const d = p.data;
  const { supabase, user } = await requireRole(["super_admin", "admin_marketing"]);

  const fields = {
    type_name: d.typeName, land_area: d.landArea ?? null, building_area: d.buildingArea ?? null,
    bedrooms: d.bedrooms ?? null, bathrooms: d.bathrooms ?? null,
    electricity: blank(d.electricity), water_source: blank(d.waterSource),
    specifications: blank(d.specifications), legal_information: blank(d.legalInformation),
    payment_methods: blank(d.paymentMethods), description: blank(d.description),
    base_price: d.basePrice, booking_fee: d.bookingFee ?? null,
    data_owner_id: d.dataOwnerId ?? user.id, data_source: blank(d.dataSource),
  };

  // ----- Buat baru -----
  if (!d.id) {
    const { data, error } = await supabase.from("property_types").insert({
      ...fields, project_id: d.projectId, listing_code: d.listingCode, content_status: "draft",
      price_verified_at: d.verifyPrice ? today() : null,
    }).select("id").single();
    if (error) return dbError(error);
    revalidatePath("/admin/listings");
    return ok("Listing dibuat sebagai draft.", data.id);
  }

  // ----- Ubah -----
  const { data: old } = await supabase.from("property_types")
    .select("base_price, content_status, listing_code").eq("id", d.id).maybeSingle();
  if (!old) return fail("Listing tidak ditemukan.");

  if (old.content_status === "published" &&
      (!blank(d.legalInformation) || d.landArea == null || d.buildingArea == null || d.bedrooms == null || d.bathrooms == null))
    return fail("Listing yang sedang published wajib memiliki luas, kamar, dan legalitas. Turunkan dari publik dulu bila ingin mengosongkannya.");

  const priceChanged = Number(old.base_price) !== d.basePrice;
  if (priceChanged && old.content_status !== "draft" && !d.verifyPrice)
    return fail("Harga berubah: centang \"harga sudah diverifikasi\" agar tanggal verifikasi tidak menyesatkan.");

  const patch: Record<string, unknown> = { ...fields };
  if (d.verifyPrice) patch.price_verified_at = today();

  const { data, error } = await supabase.from("property_types").update(patch).eq("id", d.id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak ada perubahan tersimpan. Cek hak akses proyek.");

  revalidatePath(`/properti/${old.listing_code}`);
  revalidatePath("/admin/listings");
  revalidatePath(`/admin/listings/${d.id}`);
  return ok("Perubahan disimpan.", d.id);
}

// ---------- Ubah status publikasi ----------
export async function setContentStatus(input: unknown): Promise<Result> {
  const p = z.object({ typeId: z.string().uuid(), status: z.enum(CONTENT_STATUSES) }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { typeId, status } = p.data;
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);

  const { data: t } = await supabase.from("property_types")
    .select("*, projects(is_published, slug, cities(is_active, slug))").eq("id", typeId).maybeSingle();
  if (!t) return fail("Listing tidak ditemukan.");

  const current = t.content_status as ContentStatus;
  if (!TRANSITIONS[current].includes(status))
    return fail(`Tidak bisa dari ${current} ke ${status}.`);

  if (status === "published") {
    const project = unwrap(t.projects as { is_published: boolean; slug: string; cities: unknown } | { is_published: boolean; slug: string; cities: unknown }[] | null);
    const city = unwrap(project?.cities as { is_active: boolean; slug: string } | { is_active: boolean; slug: string }[] | null);
    const { count } = await supabase.from("units").select("id", { count: "exact", head: true }).eq("property_type_id", typeId);
    const { blockers } = checkReadiness({ type: t, project, city, unitCount: count ?? 0 });
    if (blockers.length) return fail("Belum bisa dipublikasikan:\n• " + blockers.join("\n• "));
  }

  const { data, error } = await supabase.from("property_types")
    .update({ content_status: status }).eq("id", typeId).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak punya akses ke proyek ini.");

  revalidatePath(`/properti/${t.listing_code}`);
  revalidatePath(`/admin/listings/${typeId}`);
  revalidatePath("/admin/listings");
  revalidatePath("/");
  return ok(status === "published" ? "Listing dipublikasikan." : "Status diperbarui.");
}

// ---------- Publikasi proyek (syarat listing tampil di publik) ----------
export async function setProjectPublished(input: unknown): Promise<Result> {
  const p = z.object({ projectId: z.string().uuid(), published: z.boolean() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);

  const { data, error } = await supabase.from("projects")
    .update({ is_published: p.data.published }).eq("id", p.data.projectId).select("id, slug");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak punya akses ke proyek ini.");

  revalidatePath("/", "layout"); // semua halaman publik bergantung pada status proyek
  revalidatePath("/admin/listings");
  return ok(p.data.published ? "Proyek dipublikasikan." : "Proyek disembunyikan. Semua listingnya tidak tampil di publik.");
}
