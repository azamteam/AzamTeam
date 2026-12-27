import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Tujuan tautan email Supabase (alur PKCE ?code=).
 *  - next=/atur-password : reset password. Sesi dipertahankan agar bisa mengisi password baru.
 *  - lainnya            : konfirmasi pendaftaran. Akun baru nonaktif, jadi sesi langsung diakhiri.
 * Catatan: alur ?code= mengharuskan tautan dibuka di browser yang sama dengan yang meminta.
 * Untuk lintas perangkat, pakai template email dengan token_hash ke /auth/confirm (lihat SETUP_DEPLOY.md).
 */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = req.nextUrl.searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (next === "/atur-password") {
      return NextResponse.redirect(new URL(error ? "/lupa-password?error=link" : "/atur-password", req.url));
    }
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/login?info=verified", req.url));
}
