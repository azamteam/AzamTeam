import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { PROJECT_STATUS_LABEL } from "@/features/projects/constants";

export default async function ProjectsPage() {
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);
  const { data } = await supabase.from("projects")
    .select("id, name, project_status, is_published, cities(name), developers(name), property_types(count)")
    .order("name");

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Proyek</h1>
        <div className="flex gap-2">
          <Link href="/admin/areas" className="rounded-lg bg-white px-3 py-2 text-sm">Kota</Link>
          <Link href="/admin/projects/new" className="rounded-lg bg-navy px-3 py-2 text-sm font-semibold text-white">+ Proyek</Link>
        </div>
      </div>
      <ul className="space-y-2">
        {(data ?? []).map((p) => {
          const city = unwrap(p.cities as { name: string } | { name: string }[] | null);
          const dev = unwrap(p.developers as { name: string } | { name: string }[] | null);
          const listings = (p.property_types as { count: number }[] | null)?.[0]?.count ?? 0;
          return (
            <li key={p.id}>
              <Link href={`/admin/projects/${p.id}`} className="block rounded-lg bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    <p className="text-xs opacity-60">{city?.name}{dev ? ` · ${dev.name}` : ""} · {listings} listing</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${p.is_published ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>
                    {p.is_published ? "Publik" : "Tersembunyi"}
                  </span>
                </div>
                <p className="mt-1 text-xs opacity-70">{PROJECT_STATUS_LABEL[p.project_status as keyof typeof PROJECT_STATUS_LABEL] ?? p.project_status}</p>
              </Link>
            </li>
          );
        })}
        {(data ?? []).length === 0 && <li className="rounded-lg bg-white p-4 text-center text-sm opacity-60">Belum ada proyek.</li>}
      </ul>
    </div>
  );
}
