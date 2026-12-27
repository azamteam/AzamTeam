import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["recovery", "signup", "email"];

/** Tautan email berbasis token_hash. Tidak bergantung pada cookie browser peminta, jadi aman dibuka di ponsel. */
export async function GET(req: NextRequest) {
  const tokenHash = req.nextUrl.searchParams.get("token_hash");
  const type = req.nextUrl.searchParams.get("type") as EmailOtpType | null;

  if (!tokenHash || !type || !TYPES.includes(type)) {
    return NextResponse.redirect(new URL("/login?error=forbidden", req.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });

  if (type === "recovery") {
    return NextResponse.redirect(new URL(error ? "/lupa-password?error=link" : "/atur-password", req.url));
  }
  if (!error) await supabase.auth.signOut(); // akun baru nonaktif sampai disetujui admin
  return NextResponse.redirect(new URL(error ? "/login?error=forbidden" : "/login?info=verified", req.url));
}
