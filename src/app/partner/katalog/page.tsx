import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { getCities, searchListings } from "@/features/catalog/queries";
import { stockHeadline } from "@/features/inventory/stock";
import Cover from "@/components/shared/Cover";
import { rupiahRingkas } from "@/lib/format";

export default async function PartnerCatalog({ searchParams }: { searchParams: Promise<{ q?: string; city?: string }> }) {
  const { q, city } = await searchParams;
  await requireRole(["partner"]);
  const [cities, listings] = await Promise.all([getCities(), searchListings({ q, city })]);

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Katalog properti</h1>

      <form className="flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">Cari</label>
        <input id="q" name="q" defaultValue={q ?? ""} placeholder="Cari proyek atau tipe…" className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm" />
        {city && <input type="hidden" name="city" value={city} />}
        <button className="rounded-md bg-navy px-4 text-sm font-semibold text-white">Cari</button>
      </form>

      <nav className="flex flex-wrap gap-2 text-sm">
        <Link href="/partner/katalog" className={`rounded-full px-3 py-1 ${!city ? "bg-navy text-white" : "bg-white"}`}>Semua</Link>
        {cities.map((c) => (
          <Link key={c.id} href={`/partner/katalog?city=${c.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full px-3 py-1 ${city === c.slug ? "bg-navy text-white" : "bg-white"}`}>{c.name}</Link>
        ))}
      </nav>

      <ul className="space-y-2">
        {listings.map((l) => {
          const s = stockHeadline(l);
          return (
            <li key={l.id}>
              <Link href={`/partner/katalog/${l.listing_code}`} className="flex gap-3 rounded-lg bg-white p-2 shadow-sm">
                <Cover path={l.cover} alt={l.project_name} className="h-20 w-24 shrink-0 rounded-md text-2xl" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{l.project_name} · Tipe {l.type_name}</p>
                  <p className="text-xs opacity-60">{l.city_name} · {l.listing_code}</p>
                  <p className="text-sm font-semibold text-navy">{rupiahRingkas(l.min_available_price ?? l.base_price)}</p>
                  <p className="text-xs">{s.label}</p>
                </div>
              </Link>
            </li>
          );
        })}
        {listings.length === 0 && <li className="rounded-lg bg-white p-6 text-center text-sm opacity-60">Tidak ada properti yang cocok.</li>}
      </ul>
    </div>
  );
}
