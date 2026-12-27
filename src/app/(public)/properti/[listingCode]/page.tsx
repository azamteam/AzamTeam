import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Gallery from "@/components/shared/Gallery";
import KprSimulator from "@/features/catalog/KprSimulator";
import LeadForm from "@/features/catalog/LeadForm";
import { getListing, getListingUnits, getWaNumber, getMedia } from "@/features/catalog/queries";
import { stockHeadline } from "@/features/inventory/stock";
import { buildWaLink } from "@/features/whatsapp/build-wa-link";
import WhatsAppButton from "@/features/whatsapp/WhatsAppButton";
import TrackView from "@/components/analytics/TrackView";
import { rupiah, tanggal } from "@/lib/format";
import { publicMediaUrl } from "@/lib/media/buckets";

export const revalidate = 60; // stok/harga di halaman publik maksimal tertunda ±1 menit

type Props = { params: Promise<{ listingCode: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await getListing((await params).listingCode);
  if (!l) return { title: "Properti tidak ditemukan" };
  const photos = await getMedia({ typeId: l.id });
  return {
    title: `${l.project_name} Tipe ${l.type_name} - ${l.city_name}`,
    description: `Rumah tipe ${l.type_name} di ${l.project_name}, ${l.city_name}. Harga mulai ${rupiah(l.min_available_price ?? l.base_price)}.`,
    openGraph: photos[0] ? { images: [publicMediaUrl(photos[0].storage_path)] } : undefined,
  };
}

export default async function ListingPage({ params }: Props) {
  const listing = await getListing((await params).listingCode);
  if (!listing) notFound();

  const [units, waNumber, typeMedia] = await Promise.all([
    getListingUnits(listing.id), getWaNumber(listing.id), getMedia({ typeId: listing.id }),
  ]);
  const media = typeMedia.length ? typeMedia : await getMedia({ projectId: listing.project_id }); // fallback ke galeri proyek

  const stock = stockHeadline(listing);
  const price = listing.min_available_price ?? listing.base_price; // harga aktual unit diutamakan (sudah di-COALESCE di view)
  const waHref = waNumber
    ? buildWaLink(waNumber, { listing_code: listing.listing_code, project_name: listing.project_name, city_name: listing.city_name, type_name: listing.type_name, price })
    : null;
  const tone = stock.tone === "ok" ? "bg-green-100 text-green-800" : stock.tone === "warn" ? "bg-amber-100 text-amber-800" : "bg-gray-200 text-gray-700";

  return (
    <article className="space-y-6">
      <TrackView code={listing.listing_code} name={`Tipe ${listing.type_name}`} project={listing.project_name} city={listing.city_name} price={price} />
      <nav className="text-sm opacity-70" aria-label="Breadcrumb">
        <Link href={`/area/${listing.city_slug}`} className="hover:underline">{listing.city_name}</Link> /{" "}
        <Link href={`/proyek/${listing.project_slug}`} className="hover:underline">{listing.project_name}</Link>
      </nav>

      <Gallery items={media} alt={`${listing.project_name} tipe ${listing.type_name}`} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <header>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{stock.label}</span>
            <h1 className="mt-3 font-heading text-2xl font-semibold">Rumah Minimalis Tipe {listing.type_name}</h1>
            <p className="text-sm opacity-70">{listing.project_name} • {listing.city_name}</p>
            <p className="mt-2 text-3xl font-semibold text-navy">{rupiah(price)}</p>
            {listing.booking_fee != null && <p className="text-sm opacity-70">Booking fee {rupiah(listing.booking_fee)}</p>}
          </header>

          <dl className="grid grid-cols-4 gap-2 text-center">
            {([["LT m²", listing.land_area], ["LB m²", listing.building_area], ["Kamar", listing.bedrooms], ["KM", listing.bathrooms]] as const).map(([label, val]) => (
              <div key={label} className="rounded-lg bg-white p-3 shadow-sm"><dd className="text-xl font-semibold">{val ?? "-"}</dd><dt className="text-xs opacity-70">{label}</dt></div>
            ))}
          </dl>

          <section className="grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
            {([["Ready tersedia", listing.ready_available], ["Indent tersedia", listing.indent_available], ["Booking", listing.booking_count], ["Terjual", listing.sold_count]] as const).map(([label, n]) => (
              <div key={label} className="rounded-lg bg-white p-3 shadow-sm"><b className="text-lg">{n}</b><br />{label}</div>
            ))}
          </section>
          {listing.building_count > 0 && <p className="text-sm opacity-70">{listing.building_count} unit dalam tahap pembangunan (tidak dihitung tersedia).</p>}

          {([["Spesifikasi & fasilitas", listing.specifications], ["Legalitas", listing.legal_information], ["Metode pembayaran", listing.payment_methods]] as const).map(([title, body]) =>
            body ? (
              <section key={title}>
                <h2 className="font-heading font-semibold">{title}</h2>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{body}</p>
              </section>
            ) : null)}

          {units.length > 0 && (
            <section>
              <h2 className="mb-2 font-heading font-semibold">Unit</h2>
              <ul className="divide-y rounded-lg bg-white shadow-sm">
                {units.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-2 p-3 text-sm">
                    <span className="font-medium">{u.unit_code}</span>
                    <span className="opacity-70">
                      {u.sale_status === "available" ? "Tersedia" : u.sale_status === "booking" ? "Booking" : "Terjual"} ·{" "}
                      {u.construction_status === "ready" ? "Ready" : u.construction_status === "indent" ? "Indent" : "Pembangunan"}
                    </span>
                    <span>{rupiah(u.price)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="text-xs opacity-60">
            Ketersediaan terakhir diperbarui pada {tanggal(listing.stock_verified_at)}. Harga diverifikasi {tanggal(listing.price_verified_at)}.
            Harga dan stok dapat berubah sewaktu-waktu; konfirmasi ke marketing sebelum memutuskan.
          </p>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          {waHref ? (
            <WhatsAppButton href={waHref} listingId={listing.id} listingCode={listing.listing_code} className="block w-full rounded-lg bg-navy px-5 py-3 text-center font-semibold text-white" />
          ) : <p className="text-sm opacity-70">Kontak WhatsApp belum dikonfigurasi.</p>}
          <KprSimulator price={price} />
          <LeadForm listingId={listing.id} listingCode={listing.listing_code} />
        </aside>
      </div>
    </article>
  );
}
