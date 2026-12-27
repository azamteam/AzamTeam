import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  listingId: z.string().uuid(),
  sessionId: z.string().max(100).nullish(),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const supabase = await createClient();
  await supabase.rpc("log_wa_click", {
    p_listing_id: parsed.data.listingId,
    p_referral_code: req.cookies.get("azam_ref")?.value ?? null,
    p_session: parsed.data.sessionId ?? null,
  });
  return new NextResponse(null, { status: 204 }); // gagal mencatat tidak boleh mengganggu pengguna
}
