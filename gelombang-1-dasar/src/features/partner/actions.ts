"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";

export type Result = { ok: boolean; message: string; id?: string };
const ok = (message: string, id?: string): Result => ({ ok: true, message, id });
const fail = (message: string): Result => ({ ok: false, message });

/** Partner mencatat calon konsumen. partner_id diisi database dari akun yang login (submit_lead). */
export async function createLead(input: unknown): Promise<Result> {
  const p = z.object({
    listingId: z.string().uuid("Pilih listing"),
    name: z.string().trim().min(2, "Nama konsumen wajib diisi").max(100),
    phone: z.string().trim().min(9, "Nomor telepon tidak valid").max(20),
    consent: z.literal(true, { errorMap: () => ({ message: "Konfirmasi persetujuan konsumen wajib dicentang" }) }),
    budgetRange: z.string().max(50).nullish(),
    purchaseTimeline: z.string().max(50).nullish(),
  }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Data tidak valid.");

  const { supabase } = await requireRole(["partner"]);
  const { data, error } = await supabase.rpc("submit_lead", {
    p_listing_id: p.data.listingId, p_unit_id: null,
    p_customer_name: p.data.name, p_phone: p.data.phone, p_consent: true,
    p_lead_source: "partner", p_budget_range: p.data.budgetRange ?? null,
    p_purchase_timeline: p.data.purchaseTimeline ?? null, p_referral_code: null,
  });
  if (error) return fail(error.message);
  revalidatePath("/partner"); revalidatePath("/partner/leads");
  return ok("Lead tercatat. Tim AZAM akan menindaklanjuti.", data as string);
}

export async function updateProfile(input: unknown): Promise<Result> {
  const p = z.object({
    fullName: z.string().trim().min(2, "Nama wajib diisi").max(100),
    phone: z.string().trim().min(9, "Nomor telepon tidak valid").max(20),
  }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Data tidak valid.");

  const { supabase, user } = await requireRole(["partner"]);
  const { data, error } = await supabase.from("profiles")
    .update({ full_name: p.data.fullName, phone: p.data.phone }).eq("id", user.id).select("id");
  if (error) return fail(error.message);
  if (!data?.length) return fail("Profil tidak tersimpan.");
  revalidatePath("/partner", "layout");
  return ok("Profil disimpan.");
}

/** Catat pemakaian generator narasi (untuk statistik). Kegagalan tidak mengganggu pengguna. */
export async function logCopy(input: unknown): Promise<Result> {
  const p = z.object({ templateId: z.string().uuid(), listingId: z.string().uuid() }).safeParse(input);
  if (!p.success) return fail("Data tidak valid.");
  const { supabase, user } = await requireRole(["partner"]);
  const { error } = await supabase.from("copy_generations")
    .insert({ template_id: p.data.templateId, property_type_id: p.data.listingId, generated_by: user.id });
  return error ? fail(error.message) : ok("Tercatat.");
}
