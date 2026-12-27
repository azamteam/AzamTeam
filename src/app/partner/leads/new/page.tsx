import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { searchListings } from "@/features/catalog/queries";
import PartnerLeadForm from "./PartnerLeadForm";

export default async function NewLead({ searchParams }: { searchParams: Promise<{ listing?: string }> }) {
  const { listing } = await searchParams;
  await requireRole(["partner"]);
  const listings = await searchListings({});
  const options = listings.map((l) => ({ id: l.id, label: `${l.project_name} · Tipe ${l.type_name} (${l.listing_code})` }));
  const preselect = listings.find((l) => l.listing_code === listing?.toUpperCase())?.id ?? "";

  return (
    <div className="space-y-3">
      <Link href="/partner/leads" className="text-sm text-navy underline">← Lead saya</Link>
      <h1 className="text-xl font-semibold">Catat lead baru</h1>
      <PartnerLeadForm options={options} defaultListingId={preselect} />
    </div>
  );
}
