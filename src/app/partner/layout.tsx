import { requireRole } from "@/lib/auth/require-role";
import PartnerNav from "./PartnerNav";

export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole(["partner"]);
  return (
    <div className="min-h-screen bg-offwhite text-charcoal">
      <header className="flex items-center justify-between bg-navy px-4 py-3 text-white">
        <span className="font-semibold">AZAM Partner</span>
        <div className="flex items-center gap-3 text-xs">
          <span className="opacity-80">{profile.full_name}</span>
          <form action="/auth/logout" method="post"><button className="underline">Keluar</button></form>
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-4 pb-24">{children}</main>
      <PartnerNav />
    </div>
  );
}
