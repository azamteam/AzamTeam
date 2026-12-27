import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Gallery from "@/components/shared/Gallery";
import ListingCard from "@/components/shared/ListingCard";
import { getProject, getListingsByProject, getMedia } from "@/features/catalog/queries";
import { PROJECT_STATUS_LABEL } from "@/features/projects/constants";
import { publicMediaUrl } from "@/lib/media/buckets";

export const revalidate = 60;
type Props = { params: Promise<{ projectSlug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProject((await params).projectSlug);
  if (!p) return { title: "Perumahan tidak ditemukan" };
  return {
    title: `${p.name}, ${p.city_name}`,
    description: p.description?.slice(0, 155) ?? `Perumahan ${p.name} di ${p.city_name}.`,
    openGraph: p.cover_image ? { images: [publicMediaUrl(p.cover_image)] } : undefined,
  };
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject((await params).projectSlug);
  if (!project) notFound();

  const [listings, media] = await Promise.all([getListingsByProject(project.id), getMedia({ projectId: project.id })]);
  const location = [project.village_name, project.district_name, project.city_name].filter(Boolean).join(", ");
  const status = PROJECT_STATUS_LABEL[project.project_status as keyof typeof PROJECT_STATUS_LABEL] ?? project.project_status;

  return (
    <div className="space-y-6">
      <nav className="text-sm opacity-70" aria-label="Breadcrumb">
        <Link href="/area" className="hover:underline">Kota</Link> / <Link href={`/area/${project.city_slug}`} className="hover:underline">{project.city_name}</Link>
      </nav>

      <header>
        <span className="rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-gold">{status}</span>
        <h1 className="mt-2 font-heading text-3xl font-semibold">{project.name}</h1>
        <p className="opacity-70">{location}</p>
      </header>

      <Gallery items={media} alt={project.name} />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          {project.description && (
            <div>
              <h2 className="font-heading text-lg font-semibold">Tentang proyek</h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{project.description}</p>
            </div>
          )}
        </section>

        <aside className="space-y-3 rounded-xl bg-white p-4 text-sm shadow-sm">
          {project.address && <p><b>Alamat</b><br />{project.address}</p>}
          {project.latitude != null && project.longitude != null && (
            <a href={`https://www.google.com/maps?q=${project.latitude},${project.longitude}`} target="_blank" rel="noopener noreferrer" className="inline-block text-navy underline">
              Lihat di Google Maps ↗
            </a>
          )}
          {project.developer_name && (
            <p><b>Developer</b><br />{project.developer_name}
              {project.developer_description && <><br /><span className="opacity-70">{project.developer_description}</span></>}</p>
          )}
          <p className="text-xs opacity-60">Informasi proyek bersumber dari developer dan data agency. Konfirmasi legalitas dan detail terbaru ke marketing.</p>
        </aside>
      </div>

      <section>
        <h2 className="font-heading text-xl font-semibold">Pilihan tipe rumah</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => <ListingCard key={l.id} l={l} cover={project.cover_image} />)}
        </div>
        {listings.length === 0 && <p className="mt-2 text-sm opacity-70">Belum ada tipe rumah yang dipublikasikan.</p>}
      </section>
    </div>
  );
}
