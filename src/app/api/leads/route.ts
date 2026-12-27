import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  listingId: z.string().uuid(),
  unitId: z.string().uuid().nullish(),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(9).max(20),
  consent: z.literal(true, { errorMap: () => ({ message: "Persetujuan wajib dicentang" }) }),
  source: z.enum(["wa_click", "form"]).default("form"),
  budgetRange: z.string().max(50).nullish(),
  purchaseTimeline: z.string().max(50).nullish(),
  website: z.string().max(0).optional(), // honeypot: harus kosong
});

/**
 * Menerima lead dari form publik maupun partner yang login.
 * Lapisan perlindungan: honeypot + validasi (di sini), pembatasan laju per nomor/listing/global dan idempotensi
 * (di database, migration 0009), dan batas per-IP di Vercel Firewall (lihat docs/SETUP_DEPLOY.md).
 */
export async function POST(req: NextRequest) {
  if (Number(req.headers.get("content-length") ?? 0) > 5_000) {
    return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 413 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const d = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_lead", {
    p_listing_id: d.listingId,
    p_unit_id: d.unitId ?? null,
    p_customer_name: d.name,
    p_phone: d.phone,
    p_consent: d.consent,
    p_lead_source: d.source,
    p_budget_range: d.budgetRange ?? null,
    p_purchase_timeline: d.purchaseTimeline ?? null,
    p_referral_code: req.cookies.get("azam_ref")?.value ?? null,
  });

  if (error) {
    if (error.code === "P0429") {
      return NextResponse.json({ error: error.message }, { status: 429, headers: { "Retry-After": "300" } });
    }
    // P0001 = pesan validasi buatan sendiri (aman ditampilkan). Galat lain disamarkan agar detail internal tidak bocor.
    if (error.code === "P0001") return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("submit_lead gagal", error.code, error.message);
    return NextResponse.json({ error: "Terjadi kesalahan. Silakan coba lagi." }, { status: 500 });
  }
  return NextResponse.json({ id: data }, { status: 201 });
}
