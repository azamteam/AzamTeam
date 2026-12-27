import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import ListingForm from "../ListingForm";

export default async function NewListing() {
  const { supabase, user } = await requireRole(["super_admin", "admin_marketing"]);
  const [{ data: projects }, { data: staff }] = await Promise.all([
    supabase.from("projects").select("id, name, cities(name)").order("name"),
    supabase.from("profiles").select("id, full_name").in("role_id", [1, 2]).eq("is_active", true),
  ]);

  return (
    <div className="space-y-3">
      <Link href="/admin/listings" className="text-sm text-navy underline">← Semua listing</Link>
      <h1 className="text-xl font-semibold">Listing baru</h1>
      <ListingForm
        mode="create"
        defaultOwnerId={user.id}
        projects={(projects ?? []).map((p) => ({ id: p.id, name: p.name, city: unwrap(p.cities as { name: string } | { name: string }[] | null)?.name ?? "" }))}
        staff={(staff ?? []).map((s) => ({ id: s.id, name: s.full_name ?? "Tanpa nama" }))}
      />
    </div>
  );
}
