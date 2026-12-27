import Link from "next/link";
import ProjectCard from "@/components/shared/ProjectCard";
import ListingCard from "@/components/shared/ListingCard";
import WhatsAppLink from "@/components/shared/WhatsAppLink";
import { getCities, getAllProjects, getLatestListings, getMinPriceByProject, getCoverByProject, getCentralWa } from "@/features/catalog/queries";

export const revalidate = 60;

export default async function HomePage() {
  const [cities, projects, latest, minPrice, covers, centralWa] = await Promise.all([
    getCities(), getAllProjects(), getLatestListings(6), getMinPriceByProject(), getCoverByProject(), getCentralWa(),
  ]);
  // Proyek yang punya foto sampul ditampilkan lebih dulu
  const featured = [...projects].sort((a, b) => Number(!!b.cover_image) - Number(!!a.cover_image)).slice(0, 6);

  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-navy px-5 py-10 text-white sm:px-10 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">Property Catalog</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold leading-tight sm:text-5xl">Temukan Rumah untuk Masa Depan Anda.</h1>
        <p className="mt-3 max-w-xl opacity-90">Beragam pilihan properti dari berbagai kawasan, dalam satu platform.</p>
        <form action="/cari" className="mt-6 flex max-w-xl gap-2" role="search">
          <label htmlFor="q" className="sr-only">Cari kota atau perumahan</label>
          <input id="q" name="q" required maxLength={60} placeholder="Cari kota atau perumahan…"
            className="min-w-0 flex-1 rounded-lg px-4 py-3 text-charcoal" />
          <button className="rounded-lg bg-gold px-5 py-3 font-semibold text-white">Cari</button>
        </form>
      </section>

      {cities.length > 0 && (
        <section>
          <h2 className="font-heading text-xl font-semibold">Jelajahi berdasarkan kota</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {cities.map((c) => (
              <li key={c.id}>
                <Link href={`/area/${c.slug}`} className="inline-block rounded-full bg-white px-4 py-2 text-sm font-medium shadow-sm hover:text-navy">
                  {c.name} <span className="opacity-50">· {c.active_listing_count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featured.length > 0 && (
        <section>
          <h2 className="font-heading text-xl font-semibold">Proyek unggulan</h2>
          <p className="text-sm opacity-70">Temukan hunian sesuai kebutuhan Anda.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => <ProjectCard key={p.id} p={p} minPrice={minPrice.get(p.id)} />)}
          </div>
        </section>
      )}

      {latest.length > 0 && (
        <section>
          <h2 className="font-heading text-xl font-semibold">Properti terbaru</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((l) => <ListingCard key={l.id} l={l} cover={covers.get(l.project_id)} />)}
          </div>
        </section>
      )}

      {cities.length === 0 && featured.length === 0 && (
        <p className="rounded-xl bg-white p-6 text-center opacity-70">Katalog sedang disiapkan. Silakan hubungi kami untuk informasi properti terbaru.</p>
      )}

      <section className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <h2 className="font-heading text-xl font-semibold">Butuh bantuan memilih rumah?</h2>
        <p className="mt-1 text-sm opacity-70">Konsultasikan kebutuhan, budget, dan simulasi KPR bersama tim kami.</p>
        <div className="mt-4"><WhatsAppLink number={centralWa} text="Halo AZAM PROPERTY, saya ingin berkonsultasi mengenai pilihan properti.">Konsultasi via WhatsApp</WhatsAppLink></div>
      </section>
    </div>
  );
}
