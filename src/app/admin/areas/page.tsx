import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import CityManager from "./CityManager";

export default async function AreasPage() {
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);
  const [{ data: cities }, { data: projects }] = await Promise.all([
    supabase.from("cities").select("id, name, province, is_active").order("name"),
    supabase.from("projects").select("city_id"),
  ]);
  const count = (id: string) => (projects ?? []).filter((p) => p.city_id === id).length;

  return (
    <div className="space-y-3">
      <Link href="/admin/projects" className="text-sm text-navy underline">← Proyek</Link>
      <h1 className="text-xl font-semibold">Kota &amp; Kabupaten</h1>
      <CityManager cities={(cities ?? []).map((c) => ({ ...c, projects: count(c.id) }))} />
      <p className="text-xs opacity-60">Kecamatan, desa, dan developer ditambahkan langsung dari form proyek.</p>
    </div>
  );
}
