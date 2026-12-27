"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/partner", label: "Beranda", icon: "🏠", exact: true },
  { href: "/partner/katalog", label: "Katalog", icon: "📋" },
  { href: "/partner/leads", label: "Lead", icon: "👥" },
  { href: "/partner/komisi", label: "Komisi", icon: "💰" },
  { href: "/partner/profil", label: "Profil", icon: "👤" },
];

export default function PartnerNav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu partner" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t bg-white pb-[env(safe-area-inset-bottom)]">
      {ITEMS.map((i) => {
        const active = i.exact ? path === i.href : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center py-2 text-[11px] ${active ? "font-semibold text-navy" : "opacity-60"}`}>
            <span className="text-lg leading-none" aria-hidden>{i.icon}</span>{i.label}
          </Link>
        );
      })}
    </nav>
  );
}
