import { requireRole } from "@/lib/auth/require-role";
import UserCard from "./UserCard";

export default async function AdminUsers() {
  const { supabase, user } = await requireRole(["super_admin"]);
  const [{ data: profiles }, { data: projects }, { data: assignments }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, role_id, is_active").order("role_id").order("full_name"),
    supabase.from("projects").select("id, name").order("name"),
    supabase.from("project_assignments").select("profile_id, project_id"),
  ]);
  const assigned = new Map<string, string[]>();
  for (const a of assignments ?? []) assigned.set(a.profile_id, [...(assigned.get(a.profile_id) ?? []), a.project_id]);

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Pengguna</h1>
      <p className="text-sm opacity-70">
        Akun admin dibuat dengan mendaftar lewat <code>/daftar-mitra</code>, lalu role diubah di sini menjadi Admin Marketing dan diaktifkan.
        Admin Marketing hanya dapat mengelola proyek yang ditugaskan.
      </p>
      <ul className="space-y-2">
        {(profiles ?? []).map((p) => (
          <UserCard key={p.id} me={p.id === user.id} profile={p} projects={projects ?? []} assigned={assigned.get(p.id) ?? []} />
        ))}
      </ul>
    </div>
  );
}
