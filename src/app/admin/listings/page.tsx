import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { rupiah } from "@/lib/format";
import { CONTENT_STATUSES, STATUS_LABEL, type ContentStatus } from "@/features/listings/readiness";

const TONE: Record<ContentStatus, string> = {
  draft: "bg-gray-200 text-gray-800", pending: "bg-amber-100 text-amber-800",
  published: "bg-green-100 text-green-800", unpublished: "bg-orange-100 text-orange-800",
  archived: "bg-gray-100 text-gray-500",
};

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);

  const { data } = await supabase.from("property_types")
    .select("id, listing_code, type_name, base_price, content_status, projects(name, is_published, cities(name))")
    .order("updated_at", { ascending: false });
  const all = data ?? [];
  const shown = CONTENT_STATUSES.includes(status as ContentStatus) ? all.filter((t) => t.content_status === status) : all;
  const count = (s: string) => all.filter((t) => t.content_status === s).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Listing</h1>
        <Link href="/admin/listings/new" className="rounded-lg bg-navy px-3 py-2 text-sm font-semibold text-white">+ Listing baru</Link>
      </div>

      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href="/admin/listings" className={`rounded-full px-3 py-1 ${!status ? "bg-navy text-white" : "bg-white"}`}>Semua ({all.length})</Link>
        {CONTENT_STATUSES.map((s) => (
          <Link key={s} href={`/admin/listings?status=${s}`} className={`rounded-full px-3 py-1 ${status === s ? "bg-navy text-white" : "bg-white"}`}>
            {STATUS_LABEL[s]} ({count(s)})
          </Link>
        ))}
      </nav>

      <ul className="space-y-2">
        {shown.map((t) => {
          const project = unwrap(t.projects as { name: string; is_published: boolean; cities: unknown } | { name: string; is_published: boolean; cities: unknown }[] | null);
          const city = unwrap(project?.cities as { name: string } | { name: string }[] | null);
          const s = t.content_status as ContentStatus;
          return (
            <li key={t.id}>
              <Link href={`/admin/listings/${t.id}`} className="block rounded-lg bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{project?.name} · Tipe {t.type_name}</p>
                    <p className="text-xs opacity-60">{city?.name} · {t.listing_code}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[s]}`}>{STATUS_LABEL[s]}</span>
                </div>
                <p className="mt-1 text-sm">{rupiah(t.base_price)}</p>
                {s === "published" && !project?.is_published && (
                  <p className="mt-1 text-xs font-semibold text-red-700">⚠ Proyek belum dipublikasikan: listing ini belum tampil di publik</p>
                )}
              </Link>
            </li>
          );
        })}
        {shown.length === 0 && <li className="rounded-lg bg-white p-4 text-center text-sm opacity-60">Belum ada listing.</li>}
      </ul>
    </div>
  );
}
