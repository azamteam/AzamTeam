"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";

export type Result = { ok: boolean; message: string };

const sale = z.enum(["available", "booking", "sold"]);
const construction = z.enum(["ready", "indent", "building"]);
const typeId = z.string().uuid();
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }); // YYYY-MM-DD

const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });

function dbError(e: { code?: string; message: string }): Result {
  if (e.code === "23505") return fail("Kode unit sudah ada.");
  if (e.code === "42501" || /row-level security/i.test(e.message))
    return fail("Anda tidak punya akses ke proyek ini.");
  return fail(e.message);
}

async function ctx(id: string) {
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);
  const { data: type } = await supabase
    .from("property_types").select("id, listing_code").eq("id", id).maybeSingle();
  return { supabase, type };
}

function refresh(typeIdValue: string, listingCode: string) {
  revalidatePath(`/admin/inventory/${typeIdValue}`);
  revalidatePath("/admin/inventory");
  revalidatePath(`/properti/${listingCode}`);
}

const unitCode = (listing: string, block: string, number: string) =>
  `${listing}-${block}${number}`.toUpperCase().replace(/\s+/g, "");

// ---------- Tambah satu unit ----------
export async function addUnit(input: unknown): Promise<Result> {
  const p = z.object({
    typeId, block: z.string().trim().min(1).max(10), number: z.string().trim().min(1).max(10),
    sale: sale.default("available"), construction: construction.default("ready"),
    price: z.number().int().positive().nullish(),
  }).safeParse(input);
  if (!p.success) return fail("Data unit tidak valid.");
  const d = p.data;

  const { supabase, type } = await ctx(d.typeId);
  if (!type) return fail("Listing tidak ditemukan.");

  const { error } = await supabase.from("units").insert({
    property_type_id: d.typeId, unit_code: unitCode(type.listing_code, d.block, d.number),
    block_number: d.block.toUpperCase(), unit_number: d.number,
    sale_status: d.sale, construction_status: d.construction, actual_price: d.price ?? null,
  });
  if (error) return dbError(error);
  refresh(d.typeId, type.listing_code);
  return ok("Unit ditambahkan.");
}

// ---------- Tambah unit massal (blok A, nomor 1-20) ----------
export async function bulkCreateUnits(input: unknown): Promise<Result> {
  const p = z.object({
    typeId, block: z.string().trim().min(1).max(10),
    from: z.number().int().min(1).max(999), to: z.number().int().min(1).max(999),
    pad: z.number().int().min(1).max(3).default(2),
    construction: construction.default("ready"),
  }).refine((v) => v.to >= v.from && v.to - v.from < 200, "Rentang maksimal 200 unit").safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Data tidak valid.");
  const d = p.data;

  const { supabase, type } = await ctx(d.typeId);
  if (!type) return fail("Listing tidak ditemukan.");

  const rows = [];
  for (let n = d.from; n <= d.to; n++) {
    const num = String(n).padStart(d.pad, "0");
    rows.push({
      property_type_id: d.typeId, unit_code: unitCode(type.listing_code, d.block, num),
      block_number: d.block.toUpperCase(), unit_number: num,
      sale_status: "available", construction_status: d.construction,
    });
  }
  const { error } = await supabase.from("units").insert(rows);
  if (error) return error.code === "23505" ? fail("Sebagian kode unit sudah ada. Tidak ada unit yang ditambahkan.") : dbError(error);
  refresh(d.typeId, type.listing_code);
  return ok(`${rows.length} unit ditambahkan.`);
}

// ---------- Ubah banyak unit sekaligus (juga untuk membatalkan booking) ----------
export async function bulkUpdate(input: unknown): Promise<Result> {
  const p = z.object({
    typeId, ids: z.array(z.string().uuid()).min(1).max(500),
    sale: sale.nullish(), construction: construction.nullish(),
    price: z.number().int().positive().nullish(), resetPrice: z.boolean().default(false),
  }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const d = p.data;

  const patch: Record<string, unknown> = {};
  if (d.sale) patch.sale_status = d.sale;
  if (d.construction) patch.construction_status = d.construction;
  if (d.resetPrice) patch.actual_price = null;
  else if (d.price) patch.actual_price = d.price;
  if (Object.keys(patch).length === 0) return fail("Pilih minimal satu perubahan.");

  const { supabase, type } = await ctx(d.typeId);
  if (!type) return fail("Listing tidak ditemukan.");

  const { data, error } = await supabase.from("units").update(patch)
    .in("id", d.ids).eq("property_type_id", d.typeId).select("id");
  if (error) return dbError(error);
  if (!data || data.length === 0) return fail("Tidak ada unit yang berubah. Cek hak akses proyek.");
  refresh(d.typeId, type.listing_code);
  return ok(`${data.length} unit diperbarui.`);
}

// ---------- Tandai stok terverifikasi hari ini ----------
export async function verifyStock(input: unknown): Promise<Result> {
  const p = z.object({ typeId }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase, type } = await ctx(p.data.typeId);
  if (!type) return fail("Listing tidak ditemukan.");

  const date = today();
  const { data, error } = await supabase.from("property_types")
    .update({ stock_verified_at: date }).eq("id", type.id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak ada akses ke proyek ini.");
  await supabase.from("units").update({ last_verified_at: date }).eq("property_type_id", type.id);
  refresh(type.id, type.listing_code);
  return ok("Stok ditandai terverifikasi hari ini.");
}

// ---------- Import Excel (sudah di-parse di browser, divalidasi ulang di sini) ----------
const importRow = z.object({
  block: z.string().trim().min(1).max(10), number: z.string().trim().min(1).max(10),
  sale, construction, price: z.number().int().positive().nullish(), notes: z.string().max(300).nullish(),
});

export async function importUnits(input: unknown): Promise<Result> {
  const p = z.object({ typeId, rows: z.array(importRow).min(1).max(500) }).safeParse(input);
  if (!p.success) return fail("Data import tidak valid.");
  const d = p.data;

  const { supabase, type } = await ctx(d.typeId);
  if (!type) return fail("Listing tidak ditemukan.");

  const rows = d.rows.map((r) => ({
    property_type_id: d.typeId,
    unit_code: unitCode(type.listing_code, r.block, r.number),
    block_number: r.block.toUpperCase(), unit_number: r.number,
    sale_status: r.sale, construction_status: r.construction,
    actual_price: r.price ?? null, notes: r.notes ?? null,
  }));
  const codes = rows.map((r) => r.unit_code);
  if (new Set(codes).size !== codes.length) return fail("Ada kode unit ganda di file.");

  // Cegah menimpa unit milik listing lain bila kode kebetulan sama
  const { data: existing } = await supabase.from("units")
    .select("unit_code, property_type_id").in("unit_code", codes);
  if (existing?.some((u) => u.property_type_id !== d.typeId))
    return fail("Ada kode unit yang sudah dipakai listing lain.");

  const { error } = await supabase.from("units").upsert(rows, { onConflict: "unit_code" });
  if (error) return dbError(error);
  refresh(d.typeId, type.listing_code);
  return ok(`${rows.length} unit diimpor (yang sudah ada diperbarui).`);
}
