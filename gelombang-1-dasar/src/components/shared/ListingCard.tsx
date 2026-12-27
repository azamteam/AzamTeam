import Link from "next/link";
import Cover from "./Cover";
import { rupiahRingkas } from "@/lib/format";
import { stockHeadline } from "@/features/inventory/stock";
import type { PublicListing } from "@/features/catalog/queries";

export default function ListingCard({ l, cover }: { l: PublicListing; cover?: string | null }) {
  const stock = stockHeadline(l);
  const tone = stock.tone === "ok" ? "bg-green-100 text-green-800" : stock.tone === "warn" ? "bg-amber-100 text-amber-800" : "bg-gray-200 text-gray-700";
  return (
    <Link href={`/properti/${l.listing_code}`} className="group block overflow-hidden rounded-xl bg-white shadow-sm transition hover:shadow-md">
      <Cover path={cover} alt={`${l.project_name} tipe ${l.type_name}`} className="aspect-[4/3] w-full text-4xl" />
      <div className="space-y-1 p-4">
        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{stock.label}</span>
        <h3 className="font-heading font-semibold group-hover:text-navy">{l.project_name} · Tipe {l.type_name}</h3>
        <p className="text-sm opacity-70">{l.city_name} • LT {l.land_area ?? "-"} / LB {l.building_area ?? "-"} m² • {l.bedrooms ?? "-"} KT</p>
        <p className="font-semibold text-navy">{rupiahRingkas(l.min_available_price ?? l.base_price)}</p>
      </div>
    </Link>
  );
}
