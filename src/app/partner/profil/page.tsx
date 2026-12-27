import Link from "next/link";
import { requireRole } from "@/lib/auth/require-role";
import CopyButton from "@/components/shared/CopyButton";
import { referralLink } from "@/features/partner/labels";
import ProfileForm from "./ProfileForm";

export default async function PartnerProfile() {
  const { user, profile, supabase } = await requireRole(["partner"]);
  const { data } = await supabase.from("profiles").select("full_name, phone").eq("id", user.id).single();
  const link = referralLink(profile.referral_code);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Profil mitra</h1>
      <section className="space-y-1 rounded-lg bg-white p-4 text-sm shadow-sm">
        <p><span className="opacity-60">Email:</span> {user.email}</p>
        <p><span className="opacity-60">Kode referral:</span> <b>{profile.referral_code}</b></p>
        <p className="break-all font-mono text-xs">{link}</p>
        <CopyButton text={link} label="Salin link referral" />
      </section>
      <Link href="/atur-password" className="block rounded-lg bg-white p-4 text-sm font-semibold text-navy shadow-sm">Ganti password →</Link>
      <ProfileForm fullName={data?.full_name ?? ""} phone={data?.phone ?? ""} />
    </div>
  );
}
