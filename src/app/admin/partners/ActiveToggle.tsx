"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setUserActive, type Result } from "@/features/users/actions";

export default function ActiveToggle({ userId, active }: { userId: string; active: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  return (
    <div className="space-y-1">
      <button disabled={pending}
        onClick={() => (active ? confirm("Nonaktifkan akun ini? Mitra tidak bisa masuk lagi.") : true) && start(async () => { const r = await setUserActive({ userId, active: !active }); setMsg(r); if (r.ok) router.refresh(); })}
        className={`w-full rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 ${active ? "bg-offwhite" : "bg-navy text-white"}`}>
        {active ? "Nonaktifkan" : "Aktifkan akun"}
      </button>
      {msg && !msg.ok && <p role="alert" className="text-xs text-red-800">{msg.message}</p>}
    </div>
  );
}
