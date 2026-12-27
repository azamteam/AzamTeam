"use client";

import { useActionState } from "react";
import { signUpPartner, type AuthState } from "@/features/auth/actions";

const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

export default function SignUpForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUpPartner, { error: null });

  if (state.success) return <p role="status" className="rounded-md bg-green-100 p-4 text-sm text-green-900">{state.success}</p>;

  return (
    <form action={action} className="space-y-3">
      <div><label htmlFor="fullName" className="mb-1 block text-xs font-semibold">Nama lengkap</label><input id="fullName" name="fullName" required autoComplete="name" className={f} /></div>
      <div><label htmlFor="phone" className="mb-1 block text-xs font-semibold">Nomor WhatsApp</label><input id="phone" name="phone" type="tel" inputMode="tel" required autoComplete="tel" className={f} /></div>
      <div><label htmlFor="email" className="mb-1 block text-xs font-semibold">Email</label><input id="email" name="email" type="email" required autoComplete="email" className={f} /></div>
      <div><label htmlFor="password" className="mb-1 block text-xs font-semibold">Password (min. 8 karakter)</label><input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={f} /></div>
      <label className="flex items-start gap-2 text-xs">
        <input type="checkbox" name="consent" required className="mt-0.5" />
        <span>Saya menyetujui pemrosesan data saya sesuai <a href="/kebijakan-privasi" target="_blank" className="text-navy underline">Kebijakan Privasi</a>.</span>
      </label>
      {state.error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Mengirim…" : "Daftar"}</button>
    </form>
  );
}
