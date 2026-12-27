import Link from "next/link";
import CookieSettingsButton from "@/components/analytics/CookieSettingsButton";

export default function SiteFooter() {
  return (
    <footer className="mt-16 bg-navy text-white">
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 text-sm">
        <div>
          <p className="font-heading text-lg font-semibold">AZAM PROPERTY</p>
          <p className="opacity-80">Your Property, Your Future. Informasi properti yang transparan dan pendampingan profesional.</p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-1 opacity-90">
          <Link href="/tentang-kami">Tentang Kami</Link>
          <Link href="/panduan-kpr">Panduan KPR</Link>
          <Link href="/kontak">Kontak</Link>
          <Link href="/kebijakan-privasi">Kebijakan Privasi</Link>
          <Link href="/daftar-mitra">Daftar Mitra</Link>
          <Link href="/login">Masuk</Link>
          <CookieSettingsButton />
        </nav>
        <p className="text-xs opacity-70">
          Harga, ketersediaan unit, dan promo dapat berubah sewaktu-waktu tanpa pemberitahuan. Informasi proyek bersumber dari developer dan data agency;
          konfirmasi ke marketing sebelum mengambil keputusan pembelian. Gambar dan simulasi bersifat ilustrasi.
        </p>
        <p className="text-xs opacity-60">© {new Date().getFullYear()} AZAM PROPERTY</p>
      </div>
    </footer>
  );
}
