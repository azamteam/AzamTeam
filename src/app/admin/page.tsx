import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import { STOCK_STALE_DAYS, daysSince } from "@/features/listings/readiness";

export default async function AdminOverview() {
  const { supabase, role } = await requireRole(["super_admin", "admin_marketing"]);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const [newLeads, pendingPartners, pendingListings, drafts, published, clicks] = await Promise.all([
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("lead_status", "new"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role_id", 3).eq("is_active", false),
    supabase.from("property_types").select("id", { count: "exact", head: true }).eq("content_status", "pending"),
    supabase.from("property_types").select("id", { count: "exact", head: true }).eq("content_status", "draft"),
    supabase.from("property_types").select("stock_verified_at").eq("content_status", "published"),
    supabase.from("wa_clicks").select("id", { count: "exact", head: true }).gte("created_at", weekAgo),
  ]);

  const stale = (published.data ?? []).filter((t) => { const d = daysSince(t.stock_verified_at); return d === null || d > STOCK_STALE_DAYS; }).length;

  const cards = [
    { label: "Lead baru", n: newLeads.count ?? 0, href: "/admin/leads?status=new", urgent: (newLeads.count ?? 0) > 0 },
    { label: `Stok belum diverifikasi (>${STOCK_STALE_DAYS} hari)`, n: stale, href: "/admin/inventory", urgent: stale > 0 },
    { label: "Listing menunggu verifikasi", n: pendingListings.count ?? 0, href: "/admin/listings?status=pending", urgent: false },
    { label: "Listing draft", n: drafts.count ?? 0, href: "/admin/listings?status=draft", urgent: false },
    { label: "Klik WhatsApp 7 hari", n: clicks.count ?? 0, href: "/admin/leads", urgent: false },
    ...(role === "super_admin" ? [{ label: "Mitra menunggu aktivasi", n: pendingPartners.count ?? 0, href: "/admin/partners", urgent: (pendingPartners.count ?? 0) > 0 }] : []),
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Ringkasan</h1>
      <div className="grid grid-cols-2 gap-2">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className={`rounded-lg p-4 shadow-sm ${c.urgent ? "bg-amber-50 ring-1 ring-amber-300" : "bg-white"}`}>
            <p className="text-3xl font-semibold text-navy">{c.n}</p>
            <p className="text-xs opacity-70">{c.label}</p>
          </Link>
        ))}
      </div>
      <p className="text-xs opacity-60">Angka mengikuti proyek yang ditugaskan kepada Anda.</p>
    </div>
  );
}
