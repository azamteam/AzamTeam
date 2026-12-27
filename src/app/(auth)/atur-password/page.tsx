import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ResetForm from "./ResetForm";

export const metadata: Metadata = { title: "Atur Password", robots: { index: false } };

export default async function SetPassword() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
      <>
        <h1 className="font-heading text-xl font-semibold">Tautan tidak valid</h1>
        <p className="my-3 text-sm">Tautan reset sudah kedaluwarsa, sudah dipakai, atau dibuka di perangkat yang berbeda dari yang meminta.</p>
        <Link href="/lupa-password" className="block rounded-lg bg-navy px-4 py-3 text-center font-semibold text-white">Minta tautan baru</Link>
      </>
    );
  }

  return (
    <>
      <h1 className="font-heading text-xl font-semibold">Atur password baru</h1>
      <p className="mb-4 text-sm opacity-70">Untuk akun {user.email}. Setelah disimpan, Anda keluar dari semua perangkat dan perlu masuk lagi.</p>
      <ResetForm />
    </>
  );
}
