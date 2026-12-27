"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error: string | null; success?: string };

/** Hanya path internal yang sesuai role; cegah open redirect. */
function safeNext(next: string | undefined, role: string): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  if (role === "partner") return next.startsWith("/partner") ? next : null;
  return next.startsWith("/admin") ? next : null;
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const p = z.object({
    email: z.string().trim().email().max(200),
    password: z.string().min(1).max(200),
    next: z.string().max(200).optional(),
  }).safeParse({ email: formData.get("email"), password: formData.get("password"), next: formData.get("next") || undefined });
  if (!p.success) return { error: "Email atau password tidak valid." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: p.data.email, password: p.data.password });
  if (error || !data.user) return { error: "Email atau password salah." }; // pesan sama untuk semua kegagalan

  const { data: profile } = await supabase.from("profiles").select("is_active, roles(name)").eq("id", data.user.id).single();
  const rel = profile?.roles as { name: string } | { name: string }[] | null | undefined;
  const role = Array.isArray(rel) ? rel[0]?.name : rel?.name;

  if (!profile?.is_active || !role) {
    await supabase.auth.signOut();
    return { error: "Akun belum aktif. Hubungi admin AZAM untuk aktivasi." };
  }

  const home = role === "partner" ? "/partner" : "/admin/listings";
  redirect(safeNext(p.data.next, role) ?? home);
}

export async function signUpPartner(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const p = z.object({
    fullName: z.string().trim().min(2, "Nama wajib diisi").max(100),
    phone: z.string().trim().min(9, "Nomor telepon tidak valid").max(20),
    email: z.string().trim().email("Email tidak valid").max(200),
    password: z.string().min(8, "Password minimal 8 karakter").max(100),
    consent: z.literal("on", { errorMap: () => ({ message: "Persetujuan wajib dicentang" }) }),
  }).safeParse(Object.fromEntries(formData));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Data tidak valid." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: p.data.email, password: p.data.password,
    options: {
      data: { full_name: p.data.fullName, phone: p.data.phone },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback`,
    },
  });
  if (error && error.status === 429) return { error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." };
  if (error && error.status === 422 && /password/i.test(error.message)) return { error: "Password terlalu lemah. Gunakan kombinasi yang lebih panjang." };

  // Pesan sama baik email baru maupun sudah terdaftar (tidak membocorkan keberadaan akun)
  return { error: null, success: "Pendaftaran diterima. Periksa email untuk konfirmasi (bila diminta). Akun aktif setelah disetujui admin AZAM." };
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

/** Minta tautan reset password. Respons selalu sama agar tidak membocorkan email mana yang terdaftar. */
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const p = z.object({ email: z.string().trim().email("Email tidak valid").max(200) }).safeParse({ email: formData.get("email") });
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Email tidak valid." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(p.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback?next=/atur-password`,
  });
  if (error && error.status === 429) return { error: "Terlalu banyak permintaan. Coba lagi beberapa menit lagi." };

  return { error: null, success: "Jika email itu terdaftar, tautan untuk mengatur ulang password sudah dikirim. Periksa kotak masuk dan folder spam." };
}

/** Atur password baru. Butuh sesi aktif dari tautan reset (atau pengguna yang sedang login). */
export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const p = z.object({
    password: z.string().min(8, "Password minimal 8 karakter").max(72, "Password maksimal 72 karakter"),
    confirm: z.string(),
  }).safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Data tidak valid." };
  if (p.data.password !== p.data.confirm) return { error: "Konfirmasi password tidak sama." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Tautan sudah kedaluwarsa atau tidak valid. Minta tautan baru." };

  const { error } = await supabase.auth.updateUser({ password: p.data.password });
  if (error) {
    if (error.code === "same_password") return { error: "Password baru harus berbeda dari yang lama." };
    if (error.code === "weak_password") return { error: "Password terlalu lemah. Gunakan kombinasi yang lebih panjang." };
    if (error.code === "reauthentication_needed") return { error: "Demi keamanan, masuk ulang dulu lalu coba lagi." };
    return { error: "Gagal menyimpan password. Coba lagi." };
  }

  await supabase.auth.signOut({ scope: "global" }); // cabut semua sesi lama di semua perangkat
  redirect("/login?info=password-updated");
}
