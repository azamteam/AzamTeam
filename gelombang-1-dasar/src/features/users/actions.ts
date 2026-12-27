"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";

export type Result = { ok: boolean; message: string };
const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });
const refresh = () => { revalidatePath("/admin/users"); revalidatePath("/admin/partners"); revalidatePath("/admin"); };

export async function setUserActive(input: unknown): Promise<Result> {
  const p = z.object({ userId: z.string().uuid(), active: z.boolean() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase, user } = await requireRole(["super_admin"]);
  if (p.data.userId === user.id) return fail("Anda tidak bisa menonaktifkan akun Anda sendiri.");

  const { data, error } = await supabase.from("profiles").update({ is_active: p.data.active }).eq("id", p.data.userId).select("id");
  if (error) return fail(error.message);
  if (!data?.length) return fail("Pengguna tidak ditemukan.");
  refresh();
  return ok(p.data.active ? "Akun diaktifkan." : "Akun dinonaktifkan.");
}

export async function setUserRole(input: unknown): Promise<Result> {
  const p = z.object({ userId: z.string().uuid(), roleId: z.number().int().min(1).max(3) }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase, user } = await requireRole(["super_admin"]);
  if (p.data.userId === user.id) return fail("Anda tidak bisa mengubah role akun Anda sendiri (agar tidak kehilangan akses Super Admin).");

  const { data, error } = await supabase.from("profiles").update({ role_id: p.data.roleId }).eq("id", p.data.userId).select("id");
  if (error) return fail(error.message);
  if (!data?.length) return fail("Pengguna tidak ditemukan.");
  refresh();
  return ok("Role diperbarui.");
}

/** Atur proyek yang boleh dikelola seorang Admin Marketing. */
export async function setAssignments(input: unknown): Promise<Result> {
  const p = z.object({ userId: z.string().uuid(), projectIds: z.array(z.string().uuid()).max(200) }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await requireRole(["super_admin"]);

  const { data: target } = await supabase.from("profiles").select("role_id").eq("id", p.data.userId).maybeSingle();
  if (target?.role_id !== 2) return fail("Penugasan proyek hanya untuk Admin Marketing.");

  const { data: current } = await supabase.from("project_assignments").select("project_id").eq("profile_id", p.data.userId);
  const have = new Set((current ?? []).map((r) => r.project_id as string));
  const want = new Set(p.data.projectIds);
  const toAdd = [...want].filter((id) => !have.has(id));
  const toRemove = [...have].filter((id) => !want.has(id));

  if (toRemove.length) {
    const { error } = await supabase.from("project_assignments").delete().eq("profile_id", p.data.userId).in("project_id", toRemove);
    if (error) return fail(error.message);
  }
  if (toAdd.length) {
    const { error } = await supabase.from("project_assignments").insert(toAdd.map((project_id) => ({ project_id, profile_id: p.data.userId })));
    if (error) return fail(error.message);
  }
  refresh();
  return ok("Penugasan proyek disimpan.");
}
