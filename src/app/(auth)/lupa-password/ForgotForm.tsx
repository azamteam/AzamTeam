"use client";

import { useActionState } from "react";
import { requestPasswordReset, type AuthState } from "@/features/auth/actions";

export default function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, { error: null });
  if (state.success) return <p role="status" className="rounded-md bg-green-100 p-4 text-sm text-green-900">{state.success}</p>;
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="email" className="mb-1 block text-xs font-semibold">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm" />
      </div>
      {state.error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Mengirim…" : "Kirim tautan"}</button>
    </form>
  );
}
