import Link from "next/link";
import Cover from "./Cover";
import { rupiahRingkas } from "@/lib/format";
import type { PublicProject } from "@/features/catalog/queries";

export default function ProjectCard({ p, minPrice }: { p: PublicProject; minPrice?: number }) {
  return (
    <Link href={`/proyek/${p.slug}`} className="group block overflow-hidden rounded-xl bg-white shadow-sm transition hover:shadow-md">
      <Cover path={p.cover_image} alt={p.name} className="aspect-[4/3] w-full text-4xl" />
      <div className="p-4">
        <h3 className="font-heading text-lg font-semibold group-hover:text-navy">{p.name}</h3>
        <p className="text-sm opacity-70">{p.city_name}{p.district_name ? ` • ${p.district_name}` : ""}</p>
        {minPrice != null && <p className="mt-2 font-semibold text-navy">Mulai {rupiahRingkas(minPrice)}</p>}
      </div>
    </Link>
  );
}
