"use client";

import { useMemo, useState } from "react";
import ListingCard from "@/components/shared/ListingCard";
import { listingPrice, type ListingWithCover } from "@/features/catalog/queries";

export type CityItem = ListingWithCover & { district: string | null };

const PRICE_STEPS = [
  { label: "Semua harga", max: Infinity },
  { label: "≤ Rp200 jt", max: 200_000_000 },
  { label: "≤ Rp300 jt", max: 300_000_000 },
  { label: "≤ Rp500 jt", max: 500_000_000 },
  { label: "≤ Rp1 M", max: 1_000_000_000 },
];

export default function CityListings({ items, districts }: { items: CityItem[]; districts: string[] }) {
  const [district, setDistrict] = useState("");
  const [step, setStep] = useState(0);

  const shown = useMemo(
    () => items.filter((l) => (!district || l.district === district) && listingPrice(l) <= PRICE_STEPS[step].max),
    [items, district, step]
  );

  const sel = "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm";
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {districts.length > 0 && (
          <select aria-label="Kecamatan" className={sel} value={district} onChange={(e) => setDistrict(e.target.value)}>
            <option value="">Semua kecamatan</option>
            {districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        )}
        <select aria-label="Harga maksimal" className={sel} value={step} onChange={(e) => setStep(Number(e.target.value))}>
          {PRICE_STEPS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
        </select>
      </div>
      <p className="text-xs opacity-60">{shown.length} listing</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{shown.map((l) => <ListingCard key={l.id} l={l} />)}</div>
      {shown.length === 0 && <p className="py-8 text-center text-sm opacity-60">Tidak ada listing yang cocok dengan filter.</p>}
    </div>
  );
}
