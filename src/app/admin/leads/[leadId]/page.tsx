import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { LEAD_STATUS_LABEL, LEAD_STATUS_TONE, COMMISSION_LABEL, COMMISSION_TONE } from "@/features/partner/labels";
import { normalizeWaNumber } from "@/features/whatsapp/build-wa-link";
import { rupiah, tanggal } from "@/lib/format";
import { StatusButtons, AssignForm, ActivityForm, CommissionForm } from "./LeadActions";

type Rel<T> = T | T[] | null;
const TYPE_LABEL: Record<string, string> = { call: "Telepon", wa: "WhatsApp", survey: "Survey", note: "Catatan", status_change: "Perubahan status" };

export default async function AdminLeadDetail({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  const { supabase, role } = await requireRole(["super_admin", "admin_marketing"]);

  const { data: lead } = await supabase.from("leads")
    .select("*, property_types(listing_code, type_name, projects(name)), partner:profiles!partner_id(full_name, phone)")
    .eq("id", leadId).maybeSingle();
  if (!lead) notFound();

  const [{ data: activities }, { data: commissions }, { data: staff }] = await Promise.all([
    supabase.from("lead_activities").select("id, activity_type, note, visible_to_partner, created_at, actor:profiles!actor_id(full_name)").eq("lead_id", leadId).order("created_at", { ascending: false }),
    supabase.from("commissions").select("id, amount, status, created_at").eq("lead_id", leadId).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name").in("role_id", [1, 2]).eq("is_active", true),
  ]);

  const pt = unwrap(lead.property_types as Rel<{ listing_code: string; type_name: string; projects: Rel<{ name: string }> }>);
  const project = unwrap(pt?.projects as Rel<{ name: string }>);
  const partner = unwrap(lead.partner as Rel<{ full_name: string | null; phone: string | null }>);
  const greeting = `Halo ${lead.customer_name}, kami dari AZAM PROPERTY menindaklanjuti minat Anda pada ${project?.name ?? "properti kami"} Tipe ${pt?.type_name ?? ""}. Apakah ada yang bisa kami bantu?`;
  const waHref = `https://wa.me/${normalizeWaNumber(lead.phone_number)}?text=${encodeURIComponent(greeting)}`;

  return (
    <div className="space-y-4">
      <Link href="/admin/leads" className="text-sm text-navy underline">← Semua lead</Link>

      <header className="rounded-lg bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-xl font-semibold">{lead.customer_name}</h1>
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${LEAD_STATUS_TONE[lead.lead_status]}`}>{LEAD_STATUS_LABEL[lead.lead_status]}</span>
        </div>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between"><dt className="opacity-60">Telepon</dt><dd>{lead.phone_number}</dd></div>
          <div className="flex justify-between"><dt className="opacity-60">Properti</dt><dd className="text-right">{project?.name} · Tipe {pt?.type_name} ({pt?.listing_code})</dd></div>
          <div className="flex justify-between"><dt className="opacity-60">Sumber</dt><dd>{partner ? `Mitra: ${partner.full_name}` : lead.lead_source === "wa_click" ? "Klik WhatsApp" : "Form web"}</dd></div>
          {lead.budget_range && <div className="flex justify-between"><dt className="opacity-60">Budget</dt><dd>{lead.budget_range}</dd></div>}
          {lead.purchase_timeline && <div className="flex justify-between"><dt className="opacity-60">Rencana beli</dt><dd>{lead.purchase_timeline}</dd></div>}
          <div className="flex justify-between"><dt className="opacity-60">Masuk</dt><dd>{tanggal(lead.created_at)}</dd></div>
        </dl>
        <a href={waHref} target="_blank" rel="noopener noreferrer" className="mt-3 block rounded-lg bg-navy px-4 py-2 text-center text-sm font-semibold text-white">Hubungi via WhatsApp</a>
      </header>

      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Status tindak lanjut</h2>
        <StatusButtons leadId={lead.id} current={lead.lead_status} />
      </section>

      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Marketing penanggung jawab</h2>
        <AssignForm leadId={lead.id} current={lead.assigned_marketing_id} staff={(staff ?? []).map((s) => ({ id: s.id, name: s.full_name ?? "Tanpa nama" }))} />
      </section>

      <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Riwayat follow-up</h2>
        <ActivityForm leadId={lead.id} hasPartner={!!lead.partner_id} />
        <ul className="space-y-3 text-sm">
          {(activities ?? []).map((a) => (
            <li key={a.id} className="border-l-2 border-navy/30 pl-3">
              <p className="text-xs opacity-60">
                {TYPE_LABEL[a.activity_type] ?? a.activity_type} · {unwrap(a.actor as Rel<{ full_name: string | null }>)?.full_name ?? "Sistem"} · {tanggal(a.created_at)}
                {a.visible_to_partner && " · terlihat mitra"}
              </p>
              {a.note && <p>{a.note}</p>}
            </li>
          ))}
          {(activities ?? []).length === 0 && <li className="opacity-60">Belum ada aktivitas.</li>}
        </ul>
      </section>

      {lead.partner_id && (
        <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Komisi mitra</h2>
          <ul className="space-y-1 text-sm">
            {(commissions ?? []).map((c) => (
              <li key={c.id} className="flex items-center justify-between">
                <span>{rupiah(Number(c.amount))} <span className="text-xs opacity-60">· {tanggal(c.created_at)}</span></span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COMMISSION_TONE[c.status]}`}>{COMMISSION_LABEL[c.status]}</span>
              </li>
            ))}
            {(commissions ?? []).length === 0 && <li className="opacity-60">Belum ada komisi.</li>}
          </ul>
          {role === "super_admin"
            ? <CommissionForm leadId={lead.id} />
            : <p className="text-xs opacity-60">Hanya Super Admin yang dapat mencatat atau mengubah komisi.</p>}
        </section>
      )}
    </div>
  );
}
