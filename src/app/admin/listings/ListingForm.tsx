"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveListing, type Result } from "@/features/listings/actions";

interface Initial {
  id: string; project_id: string; listing_code: string; type_name: string;
  land_area: number | null; building_area: number | null; bedrooms: number | null; bathrooms: number | null;
  electricity: string | null; water_source: string | null; specifications: string | null;
  legal_information: string | null; payment_methods: string | null; description: string | null;
  base_price: number; booking_fee: number | null; data_owner_id: string | null; data_source: string | null;
  content_status: string;
}

interface Props {
  mode: "create" | "edit";
  projects: { id: string; name: string; city: string }[];
  staff: { id: string; name: string }[];
  defaultOwnerId: string;
  initial?: Initial;
}

const input = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";
const label = "mb-1 block text-xs font-semibold";
const s = (v: unknown) => (v == null ? "" : String(v));
const n = (v: string) => (v.trim() === "" ? null : Number(v.replace(/\D/g, "")));

export default function ListingForm({ mode, projects, staff, defaultOwnerId, initial: i }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [f, setF] = useState({
    projectId: i?.project_id ?? "", listingCode: i?.listing_code ?? "", typeName: i?.type_name ?? "",
    landArea: s(i?.land_area), buildingArea: s(i?.building_area), bedrooms: s(i?.bedrooms), bathrooms: s(i?.bathrooms),
    electricity: s(i?.electricity), waterSource: s(i?.water_source), specifications: s(i?.specifications),
    legalInformation: s(i?.legal_information), paymentMethods: s(i?.payment_methods), description: s(i?.description),
    basePrice: s(i?.base_price), bookingFee: s(i?.booking_fee),
    dataOwnerId: i?.data_owner_id ?? defaultOwnerId, dataSource: s(i?.data_source), verifyPrice: false,
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await saveListing({
        id: i?.id, projectId: f.projectId, listingCode: f.listingCode, typeName: f.typeName,
        landArea: n(f.landArea), buildingArea: n(f.buildingArea), bedrooms: n(f.bedrooms), bathrooms: n(f.bathrooms),
        electricity: f.electricity, waterSource: f.waterSource, specifications: f.specifications,
        legalInformation: f.legalInformation, paymentMethods: f.paymentMethods, description: f.description,
        basePrice: n(f.basePrice) ?? 0, bookingFee: n(f.bookingFee),
        dataOwnerId: f.dataOwnerId || null, dataSource: f.dataSource, verifyPrice: f.verifyPrice,
      });
      setMsg(r);
      if (r.ok) {
        if (mode === "create" && r.id) router.push(`/admin/listings/${r.id}`);
        else router.refresh();
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg bg-white p-3 shadow-sm">
      <fieldset className="space-y-3">
        <legend className="mb-1 font-semibold">Identitas</legend>
        <div>
          <label className={label} htmlFor="project">Proyek</label>
          <select id="project" required disabled={mode === "edit"} className={input} value={f.projectId} onChange={set("projectId")}>
            <option value="">Pilih proyek…</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.city})</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={label} htmlFor="code">Kode listing</label>
            <input id="code" required disabled={mode === "edit"} className={input} placeholder="SRG-PK1-03060" value={f.listingCode} onChange={set("listingCode")} />
          </div>
          <div>
            <label className={label} htmlFor="tname">Tipe</label>
            <input id="tname" required className={input} placeholder="30/60" value={f.typeName} onChange={set("typeName")} />
          </div>
        </div>
        {mode === "edit" && <p className="text-xs opacity-60">Proyek dan kode tidak bisa diubah: dipakai di URL publik dan kode unit.</p>}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-1 font-semibold">Spesifikasi</legend>
        <div className="grid grid-cols-4 gap-2">
          {([["landArea", "LT m²"], ["buildingArea", "LB m²"], ["bedrooms", "Kamar"], ["bathrooms", "KM"]] as const).map(([k, l]) => (
            <div key={k}><label className={label}>{l}</label><input inputMode="numeric" className={input} value={f[k]} onChange={set(k)} /></div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={label}>Listrik</label><input className={input} placeholder="1300 VA" value={f.electricity} onChange={set("electricity")} /></div>
          <div><label className={label}>Sumber air</label><input className={input} placeholder="Sumur bor / PDAM" value={f.waterSource} onChange={set("waterSource")} /></div>
        </div>
        <div><label className={label}>Spesifikasi bangunan &amp; fasilitas</label><textarea rows={4} className={input} value={f.specifications} onChange={set("specifications")} /></div>
        <div><label className={label}>Deskripsi</label><textarea rows={3} className={input} value={f.description} onChange={set("description")} /></div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-1 font-semibold">Harga &amp; pembayaran</legend>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={label}>Harga acuan tipe (Rp)</label><input required inputMode="numeric" className={input} value={f.basePrice} onChange={set("basePrice")} /></div>
          <div><label className={label}>Booking fee (Rp)</label><input inputMode="numeric" className={input} value={f.bookingFee} onChange={set("bookingFee")} /></div>
        </div>
        <div><label className={label}>Metode pembayaran</label><textarea rows={2} className={input} placeholder="KPR subsidi FLPP, cash bertahap…" value={f.paymentMethods} onChange={set("paymentMethods")} /></div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={f.verifyPrice} onChange={set("verifyPrice")} />
          <span>Saya sudah memverifikasi harga ini hari ini (memperbarui tanggal verifikasi harga)</span>
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-1 font-semibold">Legalitas &amp; sumber data</legend>
        <div>
          <label className={label}>Informasi legalitas</label>
          <textarea rows={3} className={input} value={f.legalInformation} onChange={set("legalInformation")}
            placeholder="Tulis apa adanya, mis. “SHM induk atas nama developer (informasi dari developer, belum diverifikasi independen)”." />
        </div>
        <div>
          <label className={label}>Penanggung jawab data</label>
          <select className={input} value={f.dataOwnerId} onChange={set("dataOwnerId")}>
            {staff.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className={label}>Sumber informasi</label>
          <input className={input} placeholder="Konfirmasi developer via WA, 8 Des 2026" value={f.dataSource} onChange={set("dataSource")} />
        </div>
      </fieldset>

      <button disabled={pending} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">
        {pending ? "Menyimpan…" : mode === "create" ? "Simpan sebagai draft" : "Simpan perubahan"}
      </button>
      {msg && <p role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </form>
  );
}
