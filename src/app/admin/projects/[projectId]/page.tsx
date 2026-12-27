import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import MediaManager, { type MediaItem } from "@/features/media/MediaManager";
import ProjectForm from "../ProjectForm";
import ContactsPanel from "../ContactsPanel";
import PublishBar from "../PublishBar";

export default async function EditProject({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);

  const { data: p } = await supabase.from("projects").select("*, cities(is_active)").eq("id", projectId).maybeSingle();
  if (!p) notFound();

  const [c, d, v, dev, media, contacts, staff, types] = await Promise.all([
    supabase.from("cities").select("id, name").order("name"),
    supabase.from("districts").select("id, city_id, name").order("name"),
    supabase.from("villages").select("id, district_id, name").order("name"),
    supabase.from("developers").select("id, name").order("name"),
    supabase.from("media").select("id, kind, storage_path, is_public, sort_order").eq("project_id", projectId),
    supabase.from("project_contacts").select("id, marketing_id, whatsapp_number, is_active").eq("project_id", projectId).order("created_at"),
    supabase.from("profiles").select("id, full_name").in("role_id", [1, 2]).eq("is_active", true),
    supabase.from("property_types").select("id, type_name, content_status, listing_code").eq("project_id", projectId),
  ]);

  const city = unwrap(p.cities as { is_active: boolean } | { is_active: boolean }[] | null);
  const items = (media.data ?? []) as MediaItem[];
  const warnings: string[] = [];
  if (!city?.is_active) warnings.push("Kota tidak aktif: proyek tidak akan tampil di publik");
  if (!p.cover_image) warnings.push("Belum ada foto sampul");
  if (!items.some((m) => m.kind === "photo")) warnings.push("Belum ada foto proyek");
  if (p.latitude == null) warnings.push("Koordinat peta belum diisi");
  if (!p.developer_id) warnings.push("Developer belum dipilih");
  if (!(contacts.data ?? []).some((x) => x.is_active)) warnings.push("Tidak ada kontak marketing aktif: memakai WhatsApp pusat");

  return (
    <div className="space-y-4">
      <Link href="/admin/projects" className="text-sm text-navy underline">← Semua proyek</Link>
      <h1 className="text-xl font-semibold">{p.name}</h1>

      <PublishBar projectId={p.id} name={p.name} published={p.is_published} warnings={warnings} />

      <section className="rounded-lg bg-white p-3 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Listing ({(types.data ?? []).length})</h2>
          <Link href="/admin/listings/new" className="text-sm text-navy underline">+ Listing</Link>
        </div>
        <ul className="space-y-1 text-sm">
          {(types.data ?? []).map((t) => (
            <li key={t.id}><Link href={`/admin/listings/${t.id}`} className="underline">Tipe {t.type_name}</Link> <span className="text-xs opacity-60">· {t.listing_code} · {t.content_status}</span></li>
          ))}
          {(types.data ?? []).length === 0 && <li className="opacity-60">Belum ada listing.</li>}
        </ul>
      </section>

      <MediaManager scope="project" ownerId={p.id} items={items} coverPath={p.cover_image} />

      <ContactsPanel projectId={p.id} contacts={contacts.data ?? []} staff={(staff.data ?? []).map((s) => ({ id: s.id, name: s.full_name ?? "Tanpa nama" }))} />

      <ProjectForm mode="edit" cities={c.data ?? []} districts={d.data ?? []} villages={v.data ?? []} developers={dev.data ?? []} initial={p} />
    </div>
  );
}
