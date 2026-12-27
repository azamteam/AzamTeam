"use client";

import { useActionState } from "react";
import { signIn, type AuthState } from "@/features/auth/actions";

const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";

export default function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, { error: null });
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label htmlFor="email" className="mb-1 block text-xs font-semibold">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className={f} /></div>
      <div><label htmlFor="password" className="mb-1 block text-xs font-semibold">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={f} /></div>
      {state.error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-900">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Masuk…" : "Masuk"}</button>
    </form>
  );
}
