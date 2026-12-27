import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import SettingsForm from "./SettingsForm";

export default async function AdminSettings() {
  const { supabase, role } = await requireRole(["super_admin", "admin_marketing"]);
  const { data } = await supabase.from("app_settings").select("value").eq("key", "central_whatsapp").maybeSingle();
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Pengaturan</h1>
      <section className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h2 className="font-semibold">WhatsApp pusat</h2>
        <p className="text-xs opacity-70">Dipakai sebagai tujuan default semua listing dan tombol konsultasi. Nomor marketing per proyek diatur di halaman proyek.</p>
        <SettingsForm current={data?.value ?? ""} canEdit={role === "super_admin"} />
      </section>
      <Link href="/atur-password" className="block rounded-lg bg-white p-4 text-sm font-semibold text-navy shadow-sm">Ganti password akun saya →</Link>
    </div>
  );
}
