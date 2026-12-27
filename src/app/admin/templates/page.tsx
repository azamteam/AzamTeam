import { requireRole } from "@/lib/auth/require-role";
import TemplateManager from "./TemplateManager";

export default async function AdminTemplates() {
  const { supabase } = await requireRole(["super_admin", "admin_marketing"]);
  const { data } = await supabase.from("copy_templates").select("id, name, channel, body, is_active").order("name");
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Template narasi iklan</h1>
      <p className="text-sm opacity-70">Template yang aktif tampil di generator narasi milik mitra. Data faktual (harga, stok, spesifikasi) diisi otomatis dari database lewat placeholder.</p>
      <TemplateManager templates={data ?? []} />
    </div>
  );
}
