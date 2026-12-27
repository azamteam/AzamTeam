import Cover from "./Cover";
import type { PublicMedia } from "@/features/catalog/queries";

/** Galeri geser horizontal (tanpa JavaScript klien). Video ditampilkan sebagai tautan. */
export default function Gallery({ items, alt }: { items: PublicMedia[]; alt: string }) {
  const images = items.filter((m) => m.kind !== "video");
  if (images.length === 0) return null;
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" aria-label={`Galeri ${alt}`}>
      {images.map((m, i) => (
        <Cover key={m.id} path={m.storage_path} alt={`${alt} foto ${i + 1}`} className="aspect-[4/3] w-[85%] shrink-0 snap-center rounded-xl sm:w-[48%]" />
      ))}
    </div>
  );
}
