import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/require-role";
import { LEAD_STATUS_LABEL, LEAD_STATUS_TONE } from "@/features/partner/labels";
import { tanggal } from "@/lib/format";

const ACTIVITY_LABEL: Record<string, string> = {
  call: "Telepon", wa: "WhatsApp", survey: "Survey", note: "Catatan", status_change: "Perubahan status",
};

export default async function LeadDetail({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  const { supabase } = await requireRole(["partner"]);

  const { data: lead } = await supabase.from("my_leads").select("*").eq("id", leadId).maybeSingle();
  if (!lead) notFound();

  // RLS: hanya aktivitas yang ditandai boleh dilihat partner
  const { data: activities } = await supabase.from("lead_activities")
    .select("id, activity_type, note, created_at").eq("lead_id", leadId).eq("visible_to_partner", true).order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <Link href="/partner/leads" className="text-sm text-navy underline">← Lead saya</Link>

      <header className="rounded-lg bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-xl font-semibold">{lead.customer_name}</h1>
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${LEAD_STATUS_TONE[lead.lead_status]}`}>{LEAD_STATUS_LABEL[lead.lead_status]}</span>
        </div>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between"><dt className="opacity-60">Telepon</dt><dd>{lead.phone_number}</dd></div>
          <div className="flex justify-between"><dt className="opacity-60">Properti</dt><dd className="text-right">{lead.project_name} · Tipe {lead.type_name}</dd></div>
          <div className="flex justify-between"><dt className="opacity-60">Kode listing</dt><dd>{lead.listing_code}</dd></div>
          {lead.budget_range && <div className="flex justify-between"><dt className="opacity-60">Budget</dt><dd>{lead.budget_range}</dd></div>}
          {lead.purchase_timeline && <div className="flex justify-between"><dt className="opacity-60">Rencana beli</dt><dd>{lead.purchase_timeline}</dd></div>}
          <div className="flex justify-between"><dt className="opacity-60">Masuk</dt><dd>{tanggal(lead.created_at)}</dd></div>
        </dl>
      </header>

      <section className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Riwayat tindak lanjut</h2>
        <ul className="space-y-3 text-sm">
          {(activities ?? []).map((a) => (
            <li key={a.id} className="border-l-2 border-navy/30 pl-3">
              <p className="text-xs opacity-60">{ACTIVITY_LABEL[a.activity_type] ?? a.activity_type} · {tanggal(a.created_at)}</p>
              {a.note && <p>{a.note}</p>}
            </li>
          ))}
          {(activities ?? []).length === 0 && <li className="opacity-60">Belum ada pembaruan dari tim AZAM.</li>}
        </ul>
      </section>
    </div>
  );
}
