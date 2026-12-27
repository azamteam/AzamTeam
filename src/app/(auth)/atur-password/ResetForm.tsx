"use client";

import { useActionState } from "react";
import { updatePassword, type AuthState } from "@/features/auth/actions";

const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

export default function ResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, { error: null });
  return (
    <form action={action} className="space-y-3">
      <div><label htmlFor="password" className="mb-1 block text-xs font-semibold">Password baru (min. 8 karakter)</label>
        <input id="password" name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={f} /></div>
      <div><label htmlFor="confirm" className="mb-1 block text-xs font-semibold">Ulangi password baru</label>
        <input id="confirm" name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={f} /></div>
      {state.error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Menyimpan…" : "Simpan password"}</button>
    </form>
  );
}
