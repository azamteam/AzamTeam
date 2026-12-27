import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { logout } from "@/features/auth/actions";

const NAV = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/leads", label: "Lead" },
  { href: "/admin/listings", label: "Listing" },
  { href: "/admin/inventory", label: "Inventaris" },
  { href: "/admin/projects", label: "Proyek" },
  { href: "/admin/partners", label: "Mitra" },
  { href: "/admin/commissions", label: "Komisi" },
  { href: "/admin/templates", label: "Narasi" },
  { href: "/admin/settings", label: "Pengaturan" },
];
const SUPER_NAV = [
  { href: "/admin/users", label: "Pengguna" },
  { href: "/admin/audit", label: "Audit" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile, role } = await requireRole(["super_admin", "admin_marketing"]);
  const items = role === "super_admin" ? [...NAV, ...SUPER_NAV] : NAV;
  return (
    <div className="min-h-screen bg-offwhite text-charcoal">
      <header className="bg-navy px-4 py-3 text-white">
        <div className="flex items-center justify-between">
          <span className="font-semibold">AZAM Admin</span>
          <form action={logout} className="flex items-center gap-2 text-xs">
            <span className="opacity-80">{profile.full_name} · {role}</span>
            <button className="rounded border border-white/40 px-2 py-1">Keluar</button>
          </form>
        </div>
        <nav aria-label="Menu admin" className="-mx-4 mt-2 flex gap-4 overflow-x-auto whitespace-nowrap px-4 pb-1 text-sm">
          {items.map((n) => <Link key={n.href} href={n.href} className="underline-offset-4 hover:underline">{n.label}</Link>)}
        </nav>
      </header>
      <main className="mx-auto max-w-3xl p-4">{children}</main>
    </div>
  );
}
