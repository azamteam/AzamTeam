import type { Metadata } from "next";
export const metadata: Metadata = { title: "Panduan KPR", description: "Gambaran umum alur pembelian rumah dengan KPR." };

const STEPS = [
  ["Tentukan budget", "Hitung kemampuan angsuran bulanan dan uang muka yang nyaman. Gunakan simulasi di halaman listing sebagai gambaran awal."],
  ["Pilih proyek dan unit", "Bandingkan lokasi, tipe, dan ketersediaan unit. Konfirmasi stok terbaru ke marketing."],
  ["Cek legalitas", "Tanyakan dokumen proyek dan lahan, dan minta penjelasan yang dapat diverifikasi sebelum membayar apa pun."],
  ["Booking unit", "Booking fee mengikat unit pilihan Anda sesuai ketentuan tertulis. Pastikan syarat pengembalian dijelaskan."],
  ["Pengajuan KPR", "Siapkan dokumen identitas dan penghasilan sesuai persyaratan bank. Proses dan hasil penilaian ditentukan bank."],
  ["Akad dan serah terima", "Setelah disetujui, lakukan akad dan serah terima sesuai perjanjian."],
];

export default function KprGuide() {
  return (
    <article className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-heading text-2xl font-semibold">Panduan KPR</h1>
      <p className="text-sm opacity-80">Gambaran umum alur pembelian rumah. Syarat, bunga, dan biaya berbeda untuk tiap bank dan program, jadi konfirmasi langsung ke bank dan marketing kami.</p>
      <ol className="space-y-3">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="flex gap-3 rounded-xl bg-white p-4 shadow-sm">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">{i + 1}</span>
            <div><h2 className="font-semibold">{title}</h2><p className="text-sm opacity-80">{body}</p></div>
          </li>
        ))}
      </ol>
    </article>
  );
}
