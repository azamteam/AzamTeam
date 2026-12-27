import type { MetadataRoute } from "next";
import { createAnonClient } from "@/lib/supabase/anon";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = createAnonClient();
  const [cities, projects, listings] = await Promise.all([
    db.from("public_cities").select("slug"),
    db.from("public_projects").select("slug"),
    db.from("public_listings").select("listing_code, updated_at"),
  ]);
  const staticPages = ["", "/area", "/tentang-kami", "/panduan-kpr", "/kontak", "/kebijakan-privasi"].map((p) => ({ url: `${SITE}${p}` }));
  return [
    ...staticPages,
    ...(cities.data ?? []).map((c) => ({ url: `${SITE}/area/${c.slug}` })),
    ...(projects.data ?? []).map((p) => ({ url: `${SITE}/proyek/${p.slug}` })),
    ...(listings.data ?? []).map((l) => ({ url: `${SITE}/properti/${l.listing_code}`, lastModified: l.updated_at })),
  ];
}
