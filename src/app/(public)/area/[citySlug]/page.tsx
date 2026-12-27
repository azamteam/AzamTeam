import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import ProjectCard from "@/components/shared/ProjectCard";
import { getCity, getProjectsByCity, getListingsByCity } from "@/features/catalog/queries";

export const revalidate = 60;
type Props = { params: Promise<{ citySlug: string }>; searchParams: Promise<{ maks?: string; kec?: string }> };

const PRICE_STEPS = [150, 200, 300, 500, 1000]; // juta rupiah

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCity((await params).citySlug);
  return c ? { title: `Perumahan di ${c.name}`, description: `Daftar perumahan dan tipe rumah di ${c.name}. ${c.description ?? ""}`.trim() } : { title: "Kota tidak ditemukan" };
}

export default async function CityPage({ params, searchParams }: Props) {
  const { citySlug } = await params;
  const { maks, kec } = await searchParams;
  const city = await getCity(citySlug);
  if (!city) notFound();

  const [projects, listings] = await Promise.all([getProjectsByCity(citySlug), getListingsByCity(citySlug)]);

  const minByProject = new Map<string, number>();
  for (const l of listings) {
    const price = l.min_available_price ?? l.base_price;
    minByProject.set(l.project_id, Math.min(minByProject.get(l.project_id) ?? Infinity, price));
  }

  const maxPrice = PRICE_STEPS.includes(Number(maks)) ? Number(maks) * 1_000_000 : null;
  const districts = [...new Set(projects.map((p) => p.district_name).filter(Boolean))] as string[];
  const shown = projects.filter((p) =>
    (!kec || p.district_name === kec) && (!maxPrice || (minByProject.get(p.id) ?? Infinity) <= maxPrice));

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-heading text-2xl font-semibold">Perumahan di {city.name}</h1>
        {city.description && <p className="mt-1 max-w-2xl text-sm opacity-80">{city.description}</p>}
      </header>

      <form className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-3 shadow-sm" method="get">
        <div>
          <label htmlFor="kec" className="mb-1 block text-xs font-semibold">Kecamatan</label>
          <select id="kec" name="kec" defaultValue={kec ?? ""} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">Semua</option>
            {districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="maks" className="mb-1 block text-xs font-semibold">Harga maksimal</label>
          <select id="maks" name="maks" defaultValue={maks ?? ""} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">Semua</option>
            {PRICE_STEPS.map((m) => <option key={m} value={m}>{m >= 1000 ? "Rp1 miliar" : `Rp${m} juta`}</option>)}
          </select>
        </div>
        <button className="rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white">Terapkan</button>
        {(kec || maks) && <Link href={`/area/${citySlug}`} className="px-2 py-2 text-sm text-navy underline">Reset</Link>}
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => <ProjectCard key={p.id} p={p} minPrice={minByProject.get(p.id)} />)}
      </div>
      {shown.length === 0 && <p className="rounded-xl bg-white p-6 text-center opacity-70">Tidak ada perumahan yang sesuai filter.</p>}
    </div>
  );
}
