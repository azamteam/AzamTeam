import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/require-role";
import { unwrap } from "@/lib/unwrap";
import { tanggal } from "@/lib/format";
import { checkReadiness, STATUS_LABEL, TRANSITIONS, type ContentStatus } from "@/features/listings/readiness";
import MediaManager, { type MediaItem } from "@/features/media/MediaManager";
import ListingForm from "../ListingForm";
import StatusPanel from "../StatusPanel";

export default async function EditListing({ params }: { params: Promise<{ typeId: string }> }) {
  const { typeId } = await params;
  const { supabase, user } = await requireRole(["super_admin", "admin_marketing"]);

  const { data: t } = await supabase.from("property_types")
    .select("*, projects(id, name, is_published, cities(name, is_active))").eq("id", typeId).maybeSingle();
  if (!t) notFound();

  const [{ count }, { data: staff }, { data: media }] = await Promise.all([
    supabase.from("units").select("id", { count: "exact", head: true }).eq("property_type_id", typeId),
    supabase.from("profiles").select("id, full_name").in("role_id", [1, 2]).eq("is_active", true),
    supabase.from("media").select("id, kind, storage_path, is_public, sort_order").eq("property_type_id", typeId),
  ]);

  const project = unwrap(t.projects as { id: string; name: string; is_published: boolean; cities: unknown } | { id: string; name: string; is_published: boolean; cities: unknown }[] | null);
  const city = unwrap(project?.cities as { name: string; is_active: boolean } | { name: string; is_active: boolean }[] | null);
  const { blockers, warnings } = checkReadiness({ type: t, project, city, unitCount: count ?? 0 });
  const status = t.content_status as ContentStatus;

  return (
    <div className="space-y-4">
      <Link href="/admin/listings" className="text-sm text-navy underline">← Semua listing</Link>
      <header>
        <h1 className="text-xl font-semibold">{project?.name} · Tipe {t.type_name}</h1>
        <p className="text-xs opacity-60">
          {t.listing_code} · {STATUS_LABEL[status]} · Harga diverifikasi {tanggal(t.price_verified_at)} · Stok diverifikasi {tanggal(t.stock_verified_at)}
        </p>
        <Link href={`/admin/inventory/${t.id}`} className="mt-1 inline-block text-sm text-navy underline">Kelola inventaris unit ({count ?? 0}) →</Link>
      </header>

      <StatusPanel
        typeId={t.id}
        status={status}
        next={TRANSITIONS[status]}
        blockers={blockers}
        warnings={warnings}
        projectId={project?.id ?? ""}
        projectName={project?.name ?? ""}
        projectPublished={!!project?.is_published}
        publicUrl={status === "published" && project?.is_published ? `/properti/${t.listing_code}` : null}
      />

      <MediaManager scope="type" ownerId={t.id} items={(media ?? []) as MediaItem[]} />

      <ListingForm
        mode="edit"
        defaultOwnerId={user.id}
        projects={project ? [{ id: project.id, name: project.name, city: city?.name ?? "" }] : []}
        staff={(staff ?? []).map((s) => ({ id: s.id, name: s.full_name ?? "Tanpa nama" }))}
        initial={t}
      />
    </div>
  );
}
