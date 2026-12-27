import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { tanggal } from "@/lib/format";

const STALE_DAYS = 7;

export default async function InventoryIndex() {
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);

  const [{ data: types }, { data: summaries }] = await Promise.all([
    supabase.from("property_types")
      .select("id, listing_code, type_name, content_status, stock_verified_at, projects(name, cities(name))")
      .order("stock_verified_at", { ascending: true, nullsFirst: true }),
    supabase.from("inventory_summary").select("*"),
  ]);
  const sum = new Map((summaries ?? []).map((s) => [s.property_type_id as string, s]));
  const now = Date.now();

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Inventaris</h1>
      <p className="text-sm opacity-70">Diurutkan dari yang paling lama belum diverifikasi.</p>
      <ul className="space-y-2">
        {(types ?? []).map((t) => {
          const s = sum.get(t.id);
          const project = unwrap(t.projects as { name: string; cities: unknown } | { name: string; cities: unknown }[] | null);
          const city = unwrap(project?.cities as { name: string } | { name: string }[] | null);
          const days = t.stock_verified_at ? Math.floor((now - new Date(t.stock_verified_at).getTime()) / 86_400_000) : null;
          const stale = days === null || days > STALE_DAYS;
          return (
            <li key={t.id}>
              <Link href={`/admin/inventory/${t.id}`} className="block rounded-lg bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{project?.name} · Tipe {t.type_name}</p>
                    <p className="text-xs opacity-60">{city?.name} · {t.listing_code} · {t.content_status}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${stale ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                    {days === null ? "Belum diverifikasi" : stale ? `${days} hari lalu` : `Terverifikasi ${tanggal(t.stock_verified_at)}`}
                  </span>
                </div>
                <p className="mt-2 text-sm">
                  Ready {s?.ready_available ?? 0} · Indent {s?.indent_available ?? 0} · Booking {s?.booking_count ?? 0} · Terjual {s?.sold_count ?? 0}
                  {s?.building_count ? ` · Bangun ${s.building_count}` : ""}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
