import { createClient as createSupabase } from "@supabase/supabase-js";

/**
 * Client anonim TANPA cookie: untuk halaman publik agar bisa di-cache (ISR).
 * Hanya bisa membaca view public_* dan memanggil fungsi publik (lihat 0005_rls_policies.sql).
 */
export function createAnonClient() {
  return createSupabase(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
