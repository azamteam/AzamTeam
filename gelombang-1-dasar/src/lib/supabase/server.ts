import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Client server-side dengan sesi pengguna (dipakai admin, partner, API route). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(list) {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Dipanggil dari Server Component: abaikan, middleware yang me-refresh sesi.
          }
        },
      },
    }
  );
}
