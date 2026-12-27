import Link from "next/link";

const NAV = [
  { href: "/area", label: "Kota" },
  { href: "/panduan-kpr", label: "Panduan KPR" },
  { href: "/kontak", label: "Kontak" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-black/5 bg-offwhite/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-heading text-lg font-semibold tracking-wide text-navy">
          AZAM <span className="text-gold">PROPERTY</span>
        </Link>
        <nav className="flex gap-4 text-sm">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-navy">{n.label}</Link>)}
        </nav>
      </div>
    </header>
  );
}
