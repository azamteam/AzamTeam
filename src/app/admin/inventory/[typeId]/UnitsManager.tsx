"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addUnit, bulkCreateUnits, bulkUpdate, verifyStock, type Result } from "@/features/inventory/actions";
import { rupiah } from "@/lib/format";
import ExcelImport from "./ExcelImport";
import type { UnitRow } from "./page";

const SALE = { available: "Tersedia", booking: "Booking", sold: "Terjual" } as const;
const CONS = { ready: "Ready", indent: "Indent", building: "Pembangunan" } as const;
const field = "w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-sm";

export default function UnitsManager({ typeId, basePrice, units }: { typeId: string; basePrice: number; units: UnitRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // form state
  const [one, setOne] = useState({ block: "", number: "" });
  const [bulk, setBulk] = useState({ block: "", from: "1", to: "10" });
  const [edit, setEdit] = useState({ sale: "", construction: "", price: "", reset: false });

  function run(fn: () => Promise<Result>, clear = false) {
    start(async () => {
      const r = await fn();
      setMsg(r);
      if (r.ok) { if (clear) setSelected(new Set()); router.refresh(); }
    });
  }

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allChecked = units.length > 0 && units.every((u) => selected.has(u.id));

  function applyBulk() {
    if (edit.sale === "sold" && !confirm(`Tandai ${selected.size} unit sebagai TERJUAL? Pastikan transaksi sudah final.`)) return;
    run(() => bulkUpdate({
      typeId, ids: [...selected],
      sale: edit.sale || null, construction: edit.construction || null,
      price: edit.price ? Number(edit.price) : null, resetPrice: edit.reset,
    }), true);
  }

  return (
    <div className="space-y-4">
      {msg && (
        <p role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>
      )}

      <button disabled={pending} onClick={() => run(() => verifyStock({ typeId }))}
        className="w-full rounded-lg bg-gold px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
        ✓ Tandai stok terverifikasi hari ini
      </button>

      {/* Daftar unit */}
      <section className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-offwhite text-left text-xs">
            <tr>
              <th className="p-2"><input type="checkbox" aria-label="Pilih semua" checked={allChecked}
                onChange={() => setSelected(allChecked ? new Set() : new Set(units.map((u) => u.id)))} /></th>
              <th className="p-2">Unit</th><th className="p-2">Penjualan</th><th className="p-2">Kondisi</th><th className="p-2 text-right">Harga</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {units.map((u) => (
              <tr key={u.id} className={selected.has(u.id) ? "bg-blue-50" : ""}>
                <td className="p-2"><input type="checkbox" aria-label={`Pilih ${u.unit_code}`} checked={selected.has(u.id)} onChange={() => toggle(u.id)} /></td>
                <td className="p-2 font-medium">{u.unit_code}</td>
                <td className="p-2">{SALE[u.sale_status]}</td>
                <td className="p-2">{CONS[u.construction_status]}</td>
                <td className="p-2 text-right">{u.actual_price ? rupiah(u.actual_price) : <span className="opacity-50">{rupiah(basePrice)}*</span>}</td>
              </tr>
            ))}
            {units.length === 0 && <tr><td colSpan={5} className="p-4 text-center opacity-60">Belum ada unit.</td></tr>}
          </tbody>
        </table>
        <p className="p-2 text-xs opacity-60">* memakai harga acuan tipe</p>
      </section>

      {/* Ubah banyak sekaligus */}
      {selected.size > 0 && (
        <section className="sticky bottom-2 space-y-2 rounded-lg border-2 border-navy bg-white p-3 shadow-lg">
          <p className="text-sm font-semibold">{selected.size} unit dipilih</p>
          <div className="grid grid-cols-2 gap-2">
            <select className={field} value={edit.sale} onChange={(e) => setEdit({ ...edit, sale: e.target.value })}>
              <option value="">Penjualan: tetap</option>
              <option value="available">Tersedia (batalkan booking)</option>
              <option value="booking">Booking</option>
              <option value="sold">Terjual</option>
            </select>
            <select className={field} value={edit.construction} onChange={(e) => setEdit({ ...edit, construction: e.target.value })}>
              <option value="">Kondisi: tetap</option>
              <option value="ready">Ready</option><option value="indent">Indent</option><option value="building">Pembangunan</option>
            </select>
            <input className={field} inputMode="numeric" placeholder="Harga aktual (Rp)" value={edit.price}
              disabled={edit.reset} onChange={(e) => setEdit({ ...edit, price: e.target.value.replace(/\D/g, "") })} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={edit.reset} onChange={(e) => setEdit({ ...edit, reset: e.target.checked, price: "" })} /> Pakai harga acuan
            </label>
          </div>
          <button disabled={pending} onClick={applyBulk} className="w-full rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            Terapkan
          </button>
        </section>
      )}

      {/* Tambah satu unit */}
      <details className="rounded-lg bg-white p-3 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold">Tambah satu unit</summary>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input className={field} placeholder="Blok (A)" value={one.block} onChange={(e) => setOne({ ...one, block: e.target.value })} />
          <input className={field} placeholder="Nomor (01)" value={one.number} onChange={(e) => setOne({ ...one, number: e.target.value })} />
        </div>
        <button disabled={pending || !one.block || !one.number} onClick={() => run(() => addUnit({ typeId, block: one.block, number: one.number }))}
          className="mt-2 w-full rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Tambah</button>
      </details>

      {/* Tambah massal */}
      <details className="rounded-lg bg-white p-3 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold">Tambah unit massal</summary>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <input className={field} placeholder="Blok" value={bulk.block} onChange={(e) => setBulk({ ...bulk, block: e.target.value })} />
          <input className={field} inputMode="numeric" placeholder="Dari" value={bulk.from} onChange={(e) => setBulk({ ...bulk, from: e.target.value })} />
          <input className={field} inputMode="numeric" placeholder="Sampai" value={bulk.to} onChange={(e) => setBulk({ ...bulk, to: e.target.value })} />
        </div>
        <button disabled={pending || !bulk.block}
          onClick={() => run(() => bulkCreateUnits({ typeId, block: bulk.block, from: Number(bulk.from), to: Number(bulk.to) }))}
          className="mt-2 w-full rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Buat unit</button>
      </details>

      <ExcelImport typeId={typeId} onDone={(r) => { setMsg(r); if (r.ok) router.refresh(); }} />
    </div>
  );
}
