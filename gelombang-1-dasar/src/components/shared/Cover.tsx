import { publicMediaUrl } from "@/lib/media/buckets";

/** Gambar dari bucket publik, atau placeholder bila belum ada. (<img> biasa agar tidak perlu konfigurasi domain next/image.) */
export default function Cover({ path, alt, className = "" }: { path: string | null | undefined; alt: string; className?: string }) {
  if (!path) {
    return <div className={`flex items-center justify-center bg-navy/10 text-navy/40 ${className}`} role="img" aria-label={alt}>🏠</div>;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={publicMediaUrl(path)} alt={alt} loading="lazy" decoding="async" className={`object-cover ${className}`} />;
}
