"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { LEAD_STATUSES, LEAD_STATUS_LABEL } from "@/features/partner/labels";

export type Result = { ok: boolean; message: string };
const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });
const staff = () => requireRole(["super_admin", "admin_marketing"]);
const refreshLead = (id: string) => { revalidatePath(`/admin/leads/${id}`); revalidatePath("/admin/leads"); revalidatePath("/admin"); };

function dbError(e: { code?: string; message: string }): Result {
  if (e.code === "42501" || /row-level security/i.test(e.message)) return fail("Anda tidak punya akses ke lead/proyek ini.");
  return fail(e.message);
}

export async function updateLeadStatus(input: unknown): Promise<Result> {
  const p = z.object({ leadId: z.string().uuid(), status: z.enum(LEAD_STATUSES) }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase, user } = await staff();

  const { data: old } = await supabase.from("leads").select("lead_status").eq("id", p.data.leadId).maybeSingle();
  if (!old) return fail("Lead tidak ditemukan atau di luar akses Anda.");
  if (old.lead_status === p.data.status) return ok("Status tidak berubah.");

  const { data, error } = await supabase.from("leads").update({ lead_status: p.data.status }).eq("id", p.data.leadId).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak punya akses mengubah lead ini.");

  // Perubahan status tercatat di riwayat dan terlihat oleh partner
  await supabase.from("lead_activities").insert({
    lead_id: p.data.leadId, actor_id: user.id, activity_type: "status_change", visible_to_partner: true,
    note: `Status: ${LEAD_STATUS_LABEL[old.lead_status]} → ${LEAD_STATUS_LABEL[p.data.status]}`,
  });
  refreshLead(p.data.leadId);
  return ok("Status diperbarui.");
}

export async function addLeadActivity(input: unknown): Promise<Result> {
  const p = z.object({
    leadId: z.string().uuid(), type: z.enum(["call", "wa", "survey", "note"]),
    note: z.string().trim().min(1, "Catatan wajib diisi").max(1000), visibleToPartner: z.boolean().default(false),
  }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Data tidak valid.");
  const { supabase, user } = await staff();

  const { error } = await supabase.from("lead_activities").insert({
    lead_id: p.data.leadId, actor_id: user.id, activity_type: p.data.type, note: p.data.note, visible_to_partner: p.data.visibleToPartner,
  });
  if (error) return dbError(error);
  refreshLead(p.data.leadId);
  return ok("Aktivitas dicatat.");
}

export async function assignMarketing(input: unknown): Promise<Result> {
  const p = z.object({ leadId: z.string().uuid(), marketingId: z.string().uuid().nullable() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await staff();

  if (p.data.marketingId) {
    const { data: m } = await supabase.from("profiles").select("id").eq("id", p.data.marketingId).eq("is_active", true).in("role_id", [1, 2]).maybeSingle();
    if (!m) return fail("Marketing tidak valid atau tidak aktif.");
  }
  const { data, error } = await supabase.from("leads").update({ assigned_marketing_id: p.data.marketingId }).eq("id", p.data.leadId).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Tidak punya akses mengubah lead ini.");
  refreshLead(p.data.leadId);
  return ok("Penugasan marketing disimpan.");
}

// ---------- Komisi: hanya Super Admin yang boleh menulis (sesuai RLS) ----------
export async function saveCommission(input: unknown): Promise<Result> {
  const p = z.object({
    leadId: z.string().uuid(), amount: z.number().int().min(0).max(10_000_000_000),
    status: z.enum(["pending", "approved", "paid", "cancelled"]),
  }).safeParse(input);
  if (!p.success) return fail("Nominal komisi tidak valid.");
  const { supabase } = await requireRole(["super_admin"]);

  const { data: lead } = await supabase.from("leads").select("partner_id").eq("id", p.data.leadId).maybeSingle();
  if (!lead) return fail("Lead tidak ditemukan.");
  if (!lead.partner_id) return fail("Lead ini tidak berasal dari partner, jadi tidak ada komisi.");

  const { error } = await supabase.from("commissions").insert({
    lead_id: p.data.leadId, partner_id: lead.partner_id, amount: p.data.amount, status: p.data.status,
  });
  if (error) return dbError(error);
  refreshLead(p.data.leadId); revalidatePath("/admin/commissions");
  return ok("Komisi dicatat.");
}

export async function setCommissionStatus(input: unknown): Promise<Result> {
  const p = z.object({ id: z.string().uuid(), status: z.enum(["pending", "approved", "paid", "cancelled"]) }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase } = await requireRole(["super_admin"]);
  const { data, error } = await supabase.from("commissions").update({ status: p.data.status }).eq("id", p.data.id).select("id, lead_id");
  if (error) return dbError(error);
  if (!data?.length) return fail("Komisi tidak ditemukan.");
  revalidatePath("/admin/commissions"); revalidatePath(`/admin/leads/${data[0].lead_id}`);
  return ok("Status komisi diperbarui.");
}
