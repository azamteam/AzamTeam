"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";

export type Result = { ok: boolean; message: string };

export async function saveCentralWa(input: unknown): Promise<Result> {
  const p = z.object({ number: z.string().min(8).max(20) }).safeParse(input);
  if (!p.success) return { ok: false, message: "Nomor tidak valid." };

  let n = p.data.number.replace(/\D/g, "");
  if (n.startsWith("0")) n = "62" + n.slice(1);
  if (!/^62\d{8,13}$/.test(n)) return { ok: false, message: "Nomor WhatsApp tidak valid. Contoh: 081234567890" };

  const { supabase } = await requireRole(["super_admin"]);
  const { error } = await supabase.from("app_settings").upsert({ key: "central_whatsapp", value: n, updated_at: new Date().toISOString() });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/", "layout");
  return { ok: true, message: `Nomor WhatsApp pusat disimpan: +${n}` };
}
