import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/require-role";
import { getListing } from "@/features/catalog/queries";
import { renderCopy } from "@/features/copy-generator/render-template";
import { stockHeadline } from "@/features/inventory/stock";
import { daysSince, STOCK_STALE_DAYS } from "@/features/listings/readiness";
import { referralLink } from "@/features/partner/labels";
import CopyButton from "@/components/shared/CopyButton";
import { rupiah, tanggal } from "@/lib/format";
import CopyPanel, { type RenderedCopy } from "./CopyPanel";

export default async function PartnerListing({ params }: { params: Promise<{ listingCode: string }> }) {
  const { listingCode } = await params;
  const { supabase, profile } = await requireRole(["partner"]);

  const listing = await getListing(listingCode);
  if (!listing) notFound();

  const { data: templates } = await supabase.from("copy_templates").select("id, name, channel, body").eq("is_active", true).order("name");

  const price = listing.min_available_price ?? listing.base_price;
  const stock = stockHeadline(listing);
  const link = referralLink(profile.referral_code, `/properti/${listing.listing_code}`);
  const stockAge = daysSince(listing.stock_verified_at);

  // Isi template hanya dari data terverifikasi di database
  const copies: RenderedCopy[] = (templates ?? []).map((t) => {
    const r = renderCopy(t.body, {
      project_name: listing.project_name, city_name: listing.city_name, type_name: listing.type_name,
      land_area: listing.land_area, building_area: listing.building_area, bedrooms: listing.bedrooms, bathrooms: listing.bathrooms,
      price, stock_note: `${stock.label} (update ${tanggal(listing.stock_verified_at)})`, listing_url: link,
    });
    return { id: t.id, name: t.name, channel: t.channel, text: r.text, missing: r.missing };
  });

  return (
    <div className="space-y-4">
      <Link href="/partner/katalog" className="text-sm text-navy underline">← Katalog</Link>

      <header className="rounded-lg bg-white p-4 shadow-sm">
        <p className="text-xs opacity-60">{listing.listing_code} · {listing.city_name}</p>
        <h1 className="text-xl font-semibold">{listing.project_name} · Tipe {listing.type_name}</h1>
        <p className="mt-1 text-2xl font-semibold text-navy">{rupiah(price)}</p>
        <p className="mt-1 text-sm">{stock.label} · LT {listing.land_area ?? "-"} / LB {listing.building_area ?? "-"} m² · {listing.bedrooms ?? "-"} KT</p>
        <p className="mt-1 text-xs opacity-60">Harga diverifikasi {tanggal(listing.price_verified_at)} · Stok diverifikasi {tanggal(listing.stock_verified_at)}</p>
        {stockAge !== null && stockAge > STOCK_STALE_DAYS && (
          <p className="mt-2 rounded-md bg-amber-50 p-2 text-xs text-amber-900">Stok terakhir diverifikasi {stockAge} hari lalu. Konfirmasi ke marketing sebelum menyebarkan.</p>
        )}
      </header>

      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Link referral untuk listing ini</h2>
        <p className="break-all rounded-md bg-offwhite p-2 font-mono text-xs">{link}</p>
        <div className="flex gap-2">
          <CopyButton text={link} label="Salin link" />
          <Link href={`/partner/leads/new?listing=${listing.listing_code}`} className="rounded-lg bg-offwhite px-3 py-2 text-sm font-semibold">+ Catat lead</Link>
        </div>
      </section>

      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Generator narasi iklan</h2>
        <CopyPanel listingId={listing.id} copies={copies} />
      </section>
    </div>
  );
}
