import type { Metadata } from "next";
import Link from "next/link";
import Cover from "@/components/shared/Cover";
import { getCities } from "@/features/catalog/queries";

export const revalidate = 60;
export const metadata: Metadata = { title: "Pilihan Kota", description: "Daftar kota dan kabupaten tempat properti AZAM PROPERTY tersedia." };

export default async function AreaIndex() {
  const cities = await getCities();
  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-semibold">Pilih kota</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cities.map((c) => (
          <Link key={c.id} href={`/area/${c.slug}`} className="block overflow-hidden rounded-xl bg-white shadow-sm hover:shadow-md">
            <Cover path={c.cover_image} alt={c.name} className="aspect-[16/9] w-full text-4xl" />
            <div className="p-4">
              <h2 className="font-heading text-lg font-semibold">{c.name}</h2>
              <p className="text-sm opacity-70">{c.project_count} proyek • {c.active_listing_count} listing aktif</p>
            </div>
          </Link>
        ))}
        {cities.length === 0 && <p className="opacity-70">Belum ada kota yang tersedia.</p>}
      </div>
    </div>
  );
}
