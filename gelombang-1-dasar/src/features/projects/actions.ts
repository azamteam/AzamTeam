"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { slugify } from "@/lib/slug";
import { PROJECT_STATUSES } from "./constants";

export type Result = { ok: boolean; message: string; id?: string };
const ok = (message: string, id?: string): Result => ({ ok: true, message, id });
const fail = (message: string): Result => ({ ok: false, message });
const blank = (s?: string | null) => (s?.trim() ? s.trim() : null);
const txt = (max: number) => z.string().max(max).nullish();
const staff = () => requireRole(["super_admin", "admin_marketing"]);

function dbError(e: { code?: string; message: string }): Result {
  if (e.code === "23505") return fail("Nama/slug sudah dipakai.");
  if (e.code === "42501" || /row-level security/i.test(e.message)) return fail("Anda tidak punya akses.");
  return fail(e.message);
}
const publicRefresh = () => { revalidatePath("/", "layout"); revalidatePath("/admin/projects"); };

// ---------- Data referensi ----------
export async function createCity(input: unknown): Promise<Result> {
  const p = z.object({ name: z.string().trim().min(2).max(60), province: txt(60) }).safeParse(input);
  if (!p.success) return fail("Nama kota tidak valid.");
  const { supabase } = await staff();
  const { data, error } = await supabase.from("cities")
    .insert({ name: p.data.name, slug: slugify(p.data.name), province: blank(p.data.province) }).select("id").single();
  if (error) return dbError(error);
  publicRefresh(); revalidatePath("/admin/areas");
  return ok("Kota ditambahkan.", data.id);
}

export async function setCityActive(input: unknown): Promise<Result> {
  const p = z.object({ cityId: z.string().uuid(), active: z.boolean() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();
  const { data, error } = await supabase.from("cities").update({ is_active: p.data.active }).eq("id", p.data.cityId).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak ada perubahan.");
  publicRefresh(); revalidatePath("/admin/areas");
  return ok(p.data.active ? "Kota diaktifkan." : "Kota dinonaktifkan: semua proyeknya tidak tampil di publik.");
}

export async function createDistrict(input: unknown): Promise<Result> {
  const p = z.object({ cityId: z.string().uuid(), name: z.string().trim().min(2).max(60) }).safeParse(input);
  if (!p.success) return fail("Nama kecamatan tidak valid.");
  const { supabase } = await staff();
  const { data, error } = await supabase.from("districts").insert({ city_id: p.data.cityId, name: p.data.name }).select("id").single();
  if (error) return error.code === "23505" ? fail("Kecamatan sudah ada.") : dbError(error);
  revalidatePath("/admin/projects", "layout");
  return ok("Kecamatan ditambahkan.", data.id);
}

export async function createVillage(input: unknown): Promise<Result> {
  const p = z.object({ districtId: z.string().uuid(), name: z.string().trim().min(2).max(60) }).safeParse(input);
  if (!p.success) return fail("Nama desa tidak valid.");
  const { supabase } = await staff();
  const { data, error } = await supabase.from("villages").insert({ district_id: p.data.districtId, name: p.data.name }).select("id").single();
  if (error) return error.code === "23505" ? fail("Desa sudah ada.") : dbError(error);
  revalidatePath("/admin/projects", "layout");
  return ok("Desa ditambahkan.", data.id);
}

export async function createDeveloper(input: unknown): Promise<Result> {
  const p = z.object({ name: z.string().trim().min(2).max(100), verificationNote: txt(500) }).safeParse(input);
  if (!p.success) return fail("Nama developer tidak valid.");
  const { supabase } = await staff();
  const { data, error } = await supabase.from("developers")
    .insert({ name: p.data.name, verification_note: blank(p.data.verificationNote) }).select("id").single();
  if (error) return dbError(error);
  revalidatePath("/admin/projects", "layout");
  return ok("Developer ditambahkan.", data.id);
}

// ---------- Proyek ----------
const projectInput = z.object({
  id: z.string().uuid().optional(),
  cityId: z.string().uuid(),
  developerId: z.string().uuid().nullish(), districtId: z.string().uuid().nullish(), villageId: z.string().uuid().nullish(),
  name: z.string().trim().min(2, "Nama proyek wajib diisi").max(100),
  slug: z.string().trim().max(80).optional(),
  address: txt(300), description: txt(5000),
  latitude: z.number().min(-11.5).max(6.5).nullish(),
  longitude: z.number().min(94).max(141.5).nullish(),
  projectStatus: z.enum(PROJECT_STATUSES),
}).refine((v) => (v.latitude == null) === (v.longitude == null), "Isi latitude dan longitude bersamaan (atau kosongkan keduanya)");

export async function saveProject(input: unknown): Promise<Result> {
  const p = projectInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Data tidak valid.");
  const d = p.data;
  const { supabase } = await staff();

  // Konsistensi wilayah: desa ∈ kecamatan ∈ kota
  if (d.districtId) {
    const { data } = await supabase.from("districts").select("city_id").eq("id", d.districtId).maybeSingle();
    if (data?.city_id !== d.cityId) return fail("Kecamatan tidak termasuk kota yang dipilih.");
  }
  if (d.villageId) {
    const { data } = await supabase.from("villages").select("district_id").eq("id", d.villageId).maybeSingle();
    if (!d.districtId || data?.district_id !== d.districtId) return fail("Desa tidak termasuk kecamatan yang dipilih.");
  }

  const fields = {
    city_id: d.cityId, developer_id: d.developerId ?? null, district_id: d.districtId ?? null, village_id: d.villageId ?? null,
    name: d.name, address: blank(d.address), description: blank(d.description),
    latitude: d.latitude ?? null, longitude: d.longitude ?? null, project_status: d.projectStatus,
  };

  if (!d.id) {
    const slug = slugify(d.slug || d.name);
    if (!slug) return fail("Slug tidak valid.");
    const { data, error } = await supabase.from("projects").insert({ ...fields, slug, is_published: false }).select("id").single();
    if (error) return dbError(error);
    publicRefresh();
    return ok("Proyek dibuat (belum dipublikasikan).", data.id);
  }

  const { data, error } = await supabase.from("projects").update(fields).eq("id", d.id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak ada perubahan tersimpan. Cek penugasan proyek Anda.");
  publicRefresh(); revalidatePath(`/admin/projects/${d.id}`);
  return ok("Perubahan disimpan.", d.id);
}

// ---------- Kontak WhatsApp proyek ----------
function normalizeWa(raw: string): string | null {
  let n = raw.replace(/\D/g, "");
  if (n.startsWith("0")) n = "62" + n.slice(1);
  return /^62\d{8,13}$/.test(n) ? n : null;
}

export async function saveContact(input: unknown): Promise<Result> {
  const p = z.object({
    id: z.string().uuid().optional(), projectId: z.string().uuid(),
    marketingId: z.string().uuid().nullish(), whatsappNumber: z.string().min(8).max(20), isActive: z.boolean().default(true),
  }).safeParse(input);
  if (!p.success) return fail("Data kontak tidak valid.");
  const number = normalizeWa(p.data.whatsappNumber);
  if (!number) return fail("Nomor WhatsApp tidak valid. Contoh: 081234567890");

  const { supabase } = await staff();
  const row = { project_id: p.data.projectId, marketing_id: p.data.marketingId ?? null, whatsapp_number: number, is_active: p.data.isActive };
  const q = p.data.id
    ? supabase.from("project_contacts").update(row).eq("id", p.data.id).select("id")
    : supabase.from("project_contacts").insert(row).select("id");
  const { data, error } = await q;
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak ada perubahan. Cek hak akses proyek.");
  revalidatePath("/", "layout"); revalidatePath(`/admin/projects/${p.data.projectId}`);
  return ok("Kontak disimpan.");
}

export async function deleteContact(input: unknown): Promise<Result> {
  const p = z.object({ id: z.string().uuid(), projectId: z.string().uuid() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();
  const { data, error } = await supabase.from("project_contacts").delete().eq("id", p.data.id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak ada yang dihapus. Cek hak akses.");
  revalidatePath("/", "layout"); revalidatePath(`/admin/projects/${p.data.projectId}`);
  return ok("Kontak dihapus. Listing proyek ini kembali memakai WhatsApp pusat bila tidak ada kontak aktif lain.");
}
