import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Masuk", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; info?: string }> }) {
  const { next, error, info } = await searchParams;

  // Sudah login & aktif -> langsung ke dashboard sesuai role
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user && !error) {
    const { data: profile } = await supabase.from("profiles").select("is_active, roles(name)").eq("id", user.id).single();
    const rel = profile?.roles as { name: string } | { name: string }[] | null | undefined;
    const role = Array.isArray(rel) ? rel[0]?.name : rel?.name;
    if (profile?.is_active && role) redirect(role === "partner" ? "/partner" : "/admin/listings");
  }

  return (
    <>
      <h1 className="font-heading text-xl font-semibold">Masuk</h1>
      <p className="mb-4 text-sm opacity-70">Untuk admin dan mitra AZAM.</p>
      {info === "verified" && (
        <p role="status" className="mb-3 rounded-md bg-green-100 p-3 text-sm text-green-900">Email terkonfirmasi. Anda bisa masuk setelah akun diaktifkan admin AZAM.</p>
      )}
      {info === "password-updated" && (
        <p role="status" className="mb-3 rounded-md bg-green-100 p-3 text-sm text-green-900">Password berhasil diubah. Silakan masuk dengan password baru.</p>
      )}
      {error === "forbidden" && (
        <p role="alert" className="mb-3 rounded-md bg-amber-100 p-3 text-sm text-amber-900">Akun Anda tidak punya akses ke halaman itu, atau belum diaktifkan.</p>
      )}
      <LoginForm next={next} />
      <p className="mt-3 text-center text-sm"><Link href="/lupa-password" className="text-navy underline">Lupa password?</Link></p>
      <p className="mt-4 text-center text-sm">Belum punya akun? <Link href="/daftar-mitra" className="text-navy underline">Daftar sebagai mitra</Link></p>
    </>
  );
}
