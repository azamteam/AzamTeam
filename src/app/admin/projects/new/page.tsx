import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import ProjectForm from "../ProjectForm";

export default async function NewProject() {
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);
  const [c, d, v, dev] = await Promise.all([
    supabase.from("cities").select("id, name").order("name"),
    supabase.from("districts").select("id, city_id, name").order("name"),
    supabase.from("villages").select("id, district_id, name").order("name"),
    supabase.from("developers").select("id, name").order("name"),
  ]);
  return (
    <div className="space-y-3">
      <Link href="/admin/projects" className="text-sm text-navy underline">← Semua proyek</Link>
      <h1 className="text-xl font-semibold">Proyek baru</h1>
      <ProjectForm mode="create" cities={c.data ?? []} districts={d.data ?? []} villages={v.data ?? []} developers={dev.data ?? []} />
    </div>
  );
}
