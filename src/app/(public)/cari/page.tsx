import type { Metadata } from "next";
import ProjectCard from "@/components/shared/ProjectCard";
import { searchProjects, getMinPriceByProject } from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Pencarian", robots: { index: false } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const [results, minPrice] = await Promise.all([searchProjects(q), getMinPriceByProject()]);
  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-semibold">Hasil pencarian{q ? `: “${q.slice(0, 60)}”` : ""}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((p) => <ProjectCard key={p.id} p={p} minPrice={minPrice.get(p.id)} />)}
      </div>
      {results.length === 0 && <p className="rounded-xl bg-white p-6 text-center opacity-70">Tidak ada perumahan yang cocok. Coba nama kota atau kecamatan lain.</p>}
    </div>
  );
}
