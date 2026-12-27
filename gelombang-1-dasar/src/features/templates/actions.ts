"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { ALLOWED_PLACEHOLDERS, CHANNELS } from "./constants";

export type Result = { ok: boolean; message: string };
const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });
const staff = () => requireRole(["super_admin", "admin_marketing"]);
const refresh = () => revalidatePath("/admin/templates");

export async function saveTemplate(input: unknown): Promise<Result> {
  const p = z.object({
    id: z.string().uuid().optional(), name: z.string().trim().min(2, "Nama wajib diisi").max(60),
    channel: z.enum(CHANNELS), body: z.string().trim().min(10, "Isi template terlalu pendek").max(3000),
  }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Data tidak valid.");

  // Hanya placeholder yang didukung; selain itu akan tampil kosong dan membingungkan partner
  const unknown = [...p.data.body.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).filter((k) => !(ALLOWED_PLACEHOLDERS as readonly string[]).includes(k));
  if (unknown.length) return fail(`Placeholder tidak dikenal: ${[...new Set(unknown)].map((k) => `{{${k}}}`).join(", ")}`);

  const { supabase } = await staff();
  const row = { name: p.data.name, channel: p.data.channel, body: p.data.body };
  const q = p.data.id ? supabase.from("copy_templates").update(row).eq("id", p.data.id).select("id") : supabase.from("copy_templates").insert(row).select("id");
  const { data, error } = await q;
  if (error) return fail(error.message);
  if (!data?.length) return fail("Template tidak tersimpan.");
  refresh();
  return ok("Template disimpan.");
}

export async function setTemplateActive(input: unknown): Promise<Result> {
  const p = z.object({ id: z.string().uuid(), active: z.boolean() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();
  const { data, error } = await supabase.from("copy_templates").update({ is_active: p.data.active }).eq("id", p.data.id).select("id");
  if (error) return fail(error.message);
  if (!data?.length) return fail("Template tidak ditemukan.");
  refresh();
  return ok(p.data.active ? "Template diaktifkan (terlihat oleh partner)." : "Template dinonaktifkan.");
}

export async function deleteTemplate(input: unknown): Promise<Result> {
  const p = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();
  const { data, error } = await supabase.from("copy_templates").delete().eq("id", p.data.id).select("id");
  if (error) return error.code === "23503" ? fail("Template sudah pernah dipakai partner. Nonaktifkan saja, jangan dihapus.") : fail(error.message);
  if (!data?.length) return fail("Template tidak ditemukan.");
  refresh();
  return ok("Template dihapus.");
}
