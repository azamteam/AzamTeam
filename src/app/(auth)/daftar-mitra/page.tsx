import type { Metadata } from "next";
import Link from "next/link";
import SignUpForm from "./SignUpForm";

export const metadata: Metadata = { title: "Daftar Mitra", description: "Daftar sebagai Property Partner AZAM PROPERTY." };

export default function PartnerSignUp() {
  return (
    <>
      <h1 className="font-heading text-xl font-semibold">Daftar Property Partner</h1>
      <p className="mb-4 text-sm opacity-70">Bagikan properti AZAM dan lacak referral Anda. Akun aktif setelah disetujui admin.</p>
      <SignUpForm />
      <p className="mt-4 text-center text-sm">Sudah punya akun? <Link href="/login" className="text-navy underline">Masuk</Link></p>
    </>
  );
}
