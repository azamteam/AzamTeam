"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveProject, createDistrict, createVillage, createDeveloper, createCity, type Result } from "@/features/projects/actions";
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL } from "@/features/projects/constants";

interface Props {
  mode: "create" | "edit";
  cities: { id: string; name: string }[];
  districts: { id: string; city_id: string; name: string }[];
  villages: { id: string; district_id: string; name: string }[];
  developers: { id: string; name: string }[];
  initial?: {
    id: string; city_id: string; developer_id: string | null; district_id: string | null; village_id: string | null;
    name: string; slug: string; address: string | null; latitude: number | null; longitude: number | null;
    description: string | null; project_status: string;
  };
}

const input = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";
const label = "mb-1 block text-xs font-semibold";
const s = (v: unknown) => (v == null ? "" : String(v));

function QuickAdd({ placeholder, disabled, onAdd }: { placeholder: string; disabled?: boolean; onAdd: (name: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  if (!open) return <button type="button" disabled={disabled} onClick={() => setOpen(true)} className="mt-1 text-xs text-navy underline disabled:opacity-40">+ tambah baru</button>;
  return (
    <div className="mt-1 flex gap-1">
      <input autoFocus className={input} placeholder={placeholder} value={name} onChange={(e) => setName(e.target.value)} />
      <button type="button" disabled={busy || name.trim().length < 2}
        onClick={async () => { setBusy(true); await onAdd(name.trim()); setBusy(false); setName(""); setOpen(false); }}
        className="rounded-md bg-navy px-3 text-sm text-white disabled:opacity-50">OK</button>
    </div>
  );
}

export default function ProjectForm({ mode, cities, districts, villages, developers, initial: i }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Result | null>(null);
  const [f, setF] = useState({
    cityId: i?.city_id ?? "", districtId: i?.district_id ?? "", villageId: i?.village_id ?? "", developerId: i?.developer_id ?? "",
    name: i?.name ?? "", slug: i?.slug ?? "", address: s(i?.address), latitude: s(i?.latitude), longitude: s(i?.longitude),
    description: s(i?.description), projectStatus: i?.project_status ?? "selling",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const cityDistricts = districts.filter((d) => d.city_id === f.cityId);
  const districtVillages = villages.filter((v) => v.district_id === f.districtId);

  // Tambah data referensi lalu langsung memilihnya
  async function quick(fn: () => Promise<Result>, apply: (id: string) => void) {
    const r = await fn();
    setMsg(r);
    if (r.ok && r.id) { apply(r.id); router.refresh(); }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
      const r = await saveProject({
        id: i?.id, cityId: f.cityId, developerId: f.developerId || null, districtId: f.districtId || null, villageId: f.villageId || null,
        name: f.name, slug: f.slug || undefined, address: f.address, description: f.description,
        latitude: num(f.latitude), longitude: num(f.longitude), projectStatus: f.projectStatus,
      });
      setMsg(r);
      if (r.ok) { if (mode === "create" && r.id) router.push(`/admin/projects/${r.id}`); else router.refresh(); }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg bg-white p-3 shadow-sm">
      <div>
        <label className={label} htmlFor="pname">Nama proyek</label>
        <input id="pname" required className={input} value={f.name} onChange={set("name")} placeholder="Puri Kamulyan 1" />
      </div>
      <div>
        <label className={label} htmlFor="pslug">Slug URL</label>
        <input id="pslug" disabled={mode === "edit"} className={input} value={f.slug} onChange={set("slug")} placeholder="otomatis dari nama" />
        {mode === "edit" && <p className="mt-1 text-xs opacity-60">Slug tidak bisa diubah setelah dibuat (dipakai di URL publik).</p>}
      </div>

      <div>
        <label className={label}>Kota/Kabupaten</label>
        <select required className={input} value={f.cityId} onChange={(e) => setF({ ...f, cityId: e.target.value, districtId: "", villageId: "" })}>
          <option value="">Pilih kota…</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <QuickAdd placeholder="Nama kota" onAdd={(name) => quick(() => createCity({ name }), (id) => setF((p) => ({ ...p, cityId: id })))} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={label}>Kecamatan</label>
          <select className={input} disabled={!f.cityId} value={f.districtId} onChange={(e) => setF({ ...f, districtId: e.target.value, villageId: "" })}>
            <option value="">—</option>
            {cityDistricts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <QuickAdd placeholder="Nama kecamatan" disabled={!f.cityId} onAdd={(name) => quick(() => createDistrict({ cityId: f.cityId, name }), (id) => setF((p) => ({ ...p, districtId: id, villageId: "" })))} />
        </div>
        <div>
          <label className={label}>Desa/Kelurahan</label>
          <select className={input} disabled={!f.districtId} value={f.villageId} onChange={set("villageId")}>
            <option value="">—</option>
            {districtVillages.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <QuickAdd placeholder="Nama desa" disabled={!f.districtId} onAdd={(name) => quick(() => createVillage({ districtId: f.districtId, name }), (id) => setF((p) => ({ ...p, villageId: id })))} />
        </div>
      </div>

      <div>
        <label className={label}>Developer</label>
        <select className={input} value={f.developerId} onChange={set("developerId")}>
          <option value="">—</option>
          {developers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <QuickAdd placeholder="Nama developer" onAdd={(name) => quick(() => createDeveloper({ name }), (id) => setF((p) => ({ ...p, developerId: id })))} />
      </div>

      <div>
        <label className={label}>Alamat</label>
        <input className={input} value={f.address} onChange={set("address")} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className={label}>Latitude</label><input inputMode="decimal" className={input} placeholder="-7.4290" value={f.latitude} onChange={set("latitude")} /></div>
        <div><label className={label}>Longitude</label><input inputMode="decimal" className={input} placeholder="111.0190" value={f.longitude} onChange={set("longitude")} /></div>
      </div>
      <p className="-mt-2 text-xs opacity-60">Salin koordinat dari Google Maps (tekan lama pada titik lokasi).</p>

      <div>
        <label className={label}>Status proyek</label>
        <select className={input} value={f.projectStatus} onChange={set("projectStatus")}>
          {PROJECT_STATUSES.map((p) => <option key={p} value={p}>{PROJECT_STATUS_LABEL[p]}</option>)}
        </select>
      </div>
      <div>
        <label className={label}>Deskripsi &amp; fasilitas</label>
        <textarea rows={4} className={input} value={f.description} onChange={set("description")} />
      </div>

      <button disabled={pending} className="w-full rounded-lg bg-navy px-4 py-3 font-semibold text-white disabled:opacity-50">
        {pending ? "Menyimpan…" : mode === "create" ? "Buat proyek" : "Simpan perubahan"}
      </button>
      {msg && <p role="status" className={`rounded-md p-3 text-sm ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.message}</p>}
    </form>
  );
}
