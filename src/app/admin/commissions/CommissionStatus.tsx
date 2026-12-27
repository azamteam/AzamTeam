"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setCommissionStatus, type Result } from "@/features/crm/actions";
import { COMMISSION_LABEL } from "@/features/partner/labels";

export default function CommissionStatus({ id, current }: { id: string; current: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-1">
        {(["pending", "approved", "paid", "cancelled"] as const).map((s) => (
          <button key={s} disabled={pending || s === current}
            onClick={() => (s !== "cancelled" || confirm("Batalkan komisi ini?")) && start(async () => { const r = await setCommissionStatus({ id, status: s }); setMsg(r); if (r.ok) router.refresh(); })}
            className={`rounded-full px-2.5 py-1 text-xs ${s === current ? "bg-navy font-semibold text-white" : "bg-offwhite"} disabled:opacity-60`}>{COMMISSION_LABEL[s]}</button>
        ))}
      </div>
      {msg && !msg.ok && <p role="alert" className="text-xs text-red-800">{msg.message}</p>}
    </div>
  );
}
