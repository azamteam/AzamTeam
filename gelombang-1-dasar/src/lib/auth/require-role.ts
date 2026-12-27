import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "super_admin" | "admin_marketing" | "partner";

/** Pakai di layout/page server. Keamanan sebenarnya tetap RLS; ini hanya untuk UX & redirect. */
export async function requireRole(allowed: Role[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, is_active, referral_code, roles(name)")
    .eq("id", user.id)
    .single();

  const rel = profile?.roles as { name: string } | { name: string }[] | null | undefined;
  const role = (Array.isArray(rel) ? rel[0]?.name : rel?.name) as Role | undefined;

  if (!profile?.is_active || !role || !allowed.includes(role)) {
    redirect("/login?error=forbidden");
  }
  return { user, profile, role, supabase };
}
