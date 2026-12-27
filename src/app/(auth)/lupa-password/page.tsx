import type { Metadata } from "next";
import Link from "next/link";
import ForgotForm from "./ForgotForm";

export const metadata: Metadata = { title: "Lupa Password", robots: { index: false } };

export default async function ForgotPassword({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <h1 className="font-heading text-xl font-semibold">Lupa password</h1>
      <p className="mb-4 text-sm opacity-70">Masukkan email akun Anda. Kami kirim tautan untuk mengatur ulang password.</p>
      {error === "link" && (
        <p role="alert" className="mb-3 rounded-md bg-amber-100 p-3 text-sm text-amber-900">Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru di bawah.</p>
      )}
      <ForgotForm />
      <p className="mt-4 text-center text-sm"><Link href="/login" className="text-navy underline">Kembali ke halaman masuk</Link></p>
    </>
  );
}
