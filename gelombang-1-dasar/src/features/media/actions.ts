"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { MEDIA_KINDS, bucketFor, type MediaKind } from "@/lib/media/buckets";

export type Result = { ok: boolean; message: string };
const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });
const staff = () => requireRole(["super_admin", "admin_marketing"]);
const refresh = () => { revalidatePath("/", "layout"); revalidatePath("/admin/projects", "layout"); revalidatePath("/admin/listings", "layout"); };

function dbError(e: { code?: string; message: string }): Result {
  if (e.code === "42501" || /row-level security/i.test(e.message)) return fail("Anda tidak punya akses ke proyek ini.");
  return fail(e.message);
}

/** Dipanggil setelah file berhasil diunggah ke Storage dari browser. */
export async function registerMedia(input: unknown): Promise<Result> {
  const p = z.object({
    scope: z.enum(["project", "type"]), ownerId: z.string().uuid(),
    kind: z.enum(MEDIA_KINDS), path: z.string().min(10).max(300),
  }).safeParse(input);
  if (!p.success) return fail("Data media tidak valid.");
  const d = p.data;

  const prefix = `${d.scope === "project" ? "projects" : "types"}/${d.ownerId}/`;
  if (!d.path.startsWith(prefix) || d.path.includes("..")) return fail("Path file tidak sesuai.");

  const { supabase } = await staff();
  const col = d.scope === "project" ? "project_id" : "property_type_id";
  const { data: last } = await supabase.from("media").select("sort_order").eq(col, d.ownerId)
    .order("sort_order", { ascending: false }).limit(1);

  const { error } = await supabase.from("media").insert({
    [col]: d.ownerId, kind: d.kind, storage_path: d.path,
    is_public: d.kind !== "document", sort_order: (last?.[0]?.sort_order ?? -1) + 1,
  });
  if (error) {
    await supabase.storage.from(bucketFor(d.kind)).remove([d.path]); // jangan tinggalkan file yatim
    return dbError(error);
  }
  refresh();
  return ok("Media ditambahkan.");
}

export async function deleteMedia(input: unknown): Promise<Result> {
  const p = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();

  const { data: m } = await supabase.from("media").select("id, kind, storage_path, project_id").eq("id", p.data.id).maybeSingle();
  if (!m) return fail("Media tidak ditemukan.");

  const { data, error } = await supabase.from("media").delete().eq("id", m.id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak punya akses menghapus media ini.");

  await supabase.storage.from(bucketFor(m.kind as MediaKind)).remove([m.storage_path]);
  if (m.project_id) await supabase.from("projects").update({ cover_image: null }).eq("id", m.project_id).eq("cover_image", m.storage_path);
  refresh();
  return ok("Media dihapus.");
}

export async function reorderMedia(input: unknown): Promise<Result> {
  const p = z.object({ ids: z.array(z.string().uuid()).min(1).max(100) }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();
  for (let i = 0; i < p.data.ids.length; i++) {
    const { error } = await supabase.from("media").update({ sort_order: i }).eq("id", p.data.ids[i]);
    if (error) return dbError(error);
  }
  refresh();
  return ok("Urutan disimpan.");
}

export async function setProjectCover(input: unknown): Promise<Result> {
  const p = z.object({ projectId: z.string().uuid(), mediaId: z.string().uuid() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();

  const { data: m } = await supabase.from("media").select("kind, storage_path, project_id").eq("id", p.data.mediaId).maybeSingle();
  if (!m || m.project_id !== p.data.projectId || m.kind !== "photo") return fail("Pilih foto milik proyek ini.");

  const { data, error } = await supabase.from("projects").update({ cover_image: m.storage_path }).eq("id", p.data.projectId).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak punya akses.");
  refresh();
  return ok("Foto sampul diperbarui.");
}

export async function setMediaPublic(input: unknown): Promise<Result> {
  const p = z.object({ id: z.string().uuid(), isPublic: z.boolean() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();
  const { data: m } = await supabase.from("media").select("kind").eq("id", p.data.id).maybeSingle();
  if (!m || m.kind === "document") return fail("Dokumen selalu privat.");
  const { data, error } = await supabase.from("media").update({ is_public: p.data.isPublic }).eq("id", p.data.id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak punya akses.");
  refresh();
  return ok(p.data.isPublic ? "Media ditampilkan di publik." : "Media disembunyikan dari publik.");
}
