"use client";

import { useMemo, useState } from "react";
import { rupiah } from "@/lib/format";

/** Simulasi anuitas sederhana. Bukan penawaran; bunga/biaya riil mengikuti bank dan program. */
export default function KprSimulator({ price }: { price: number }) {
  const [dp, setDp] = useState(10);
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(5);

  const result = useMemo(() => {
    const principal = Math.max(0, price * (1 - dp / 100));
    const n = years * 12;
    const r = rate / 100 / 12;
    const monthly = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
    return { principal, monthly: Number.isFinite(monthly) ? monthly : 0, down: price * (dp / 100) };
  }, [price, dp, years, rate]);

  const f = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";
  return (
    <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="font-heading font-semibold">Simulasi angsuran</h2>
      <div className="grid grid-cols-3 gap-2">
        <div><label htmlFor="dp" className="mb-1 block text-xs font-semibold">DP (%)</label>
          <input id="dp" type="number" min={0} max={90} step={1} className={f} value={dp} onChange={(e) => setDp(Math.min(90, Math.max(0, Number(e.target.value))))} /></div>
        <div><label htmlFor="yr" className="mb-1 block text-xs font-semibold">Tenor (tahun)</label>
          <input id="yr" type="number" min={1} max={30} step={1} className={f} value={years} onChange={(e) => setYears(Math.min(30, Math.max(1, Number(e.target.value))))} /></div>
        <div><label htmlFor="rt" className="mb-1 block text-xs font-semibold">Bunga (%/thn)</label>
          <input id="rt" type="number" min={0} max={30} step={0.1} className={f} value={rate} onChange={(e) => setRate(Math.min(30, Math.max(0, Number(e.target.value))))} /></div>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-offwhite p-3"><dt className="text-xs opacity-70">Uang muka</dt><dd className="font-semibold">{rupiah(Math.round(result.down))}</dd></div>
        <div className="rounded-lg bg-offwhite p-3"><dt className="text-xs opacity-70">Angsuran/bulan</dt><dd className="font-semibold text-navy">{rupiah(Math.round(result.monthly))}</dd></div>
      </dl>
      <p className="text-xs opacity-60">Simulasi perkiraan, bukan penawaran. Isi bunga sesuai penawaran bank. Biaya lain (provisi, asuransi, notaris, dll.) belum termasuk.</p>
    </section>
  );
}
