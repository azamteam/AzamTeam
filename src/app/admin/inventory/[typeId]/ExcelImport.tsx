"use client";

import { useState, useTransition } from "react";
import * as XLSX from "xlsx";
import { importUnits, type Result } from "@/features/inventory/actions";
import { parseRows, type ImportRow } from "@/features/inventory/import-map";
import { calcStock } from "@/features/inventory/stock";

export default function ExcelImport({ typeId, onDone }: { typeId: string; onDone: (r: Result) => void }) {
  const [pending, start] = useTransition();
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  async function onFile(file: File | undefined) {
    setRows([]); setErrors([]);
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setErrors(["File terlalu besar (maks 2 MB)."]);
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const parsed = parseRows(XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" }));
      setRows(parsed.rows); setErrors(parsed.errors);
    } catch {
      setErrors(["File tidak bisa dibaca. Gunakan .xlsx atau .csv."]);
    }
  }

  const preview = calcStock(rows.map((r) => ({ sale_status: r.sale, construction_status: r.construction })));

  return (
    <details className="rounded-lg bg-white p-3 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold">Import dari Excel</summary>
      <p className="mt-2 text-xs opacity-70">
        Kolom: <b>Blok, Nomor, Penjualan, Kondisi</b>, opsional Harga &amp; Catatan.
        Penjualan: Belum terjual / Booking / Terjual. Kondisi: Ready / Indent / Pembangunan.
        Unit yang kodenya sudah ada akan diperbarui.
      </p>
      <input type="file" accept=".xlsx,.csv" className="mt-2 block w-full text-sm" onChange={(e) => onFile(e.target.files?.[0])} />

      {errors.length > 0 && (
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-red-800">
          {errors.slice(0, 8).map((e) => <li key={e}>{e}</li>)}
          {errors.length > 8 && <li>…dan {errors.length - 8} kesalahan lain</li>}
        </ul>
      )}

      {rows.length > 0 && (
        <div className="mt-2 space-y-2 text-sm">
          <p>{rows.length} baris valid → Ready {preview.ready_available}, Indent {preview.indent_available}, Booking {preview.booking_count}, Terjual {preview.sold_count}</p>
          <button disabled={pending || errors.length > 0}
            onClick={() => start(async () => { onDone(await importUnits({ typeId, rows })); setRows([]); })}
            className="w-full rounded-lg bg-navy px-4 py-2 font-semibold text-white disabled:opacity-50">
            {errors.length > 0 ? "Perbaiki kesalahan dulu" : `Import ${rows.length} unit`}
          </button>
        </div>
      )}
    </details>
  );
}
