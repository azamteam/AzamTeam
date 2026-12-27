import type { Metadata } from "next";
export const metadata: Metadata = { title: "Kebijakan Privasi" };

// PENTING: teks ini adalah kerangka awal. Mintalah konsultan hukum meninjau dan melengkapinya
// (identitas pengendali data, dasar hukum, masa retensi, hak subjek data, kontak) sebelum peluncuran.
export default function Privacy() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 text-sm leading-relaxed">
      <h1 className="font-heading text-2xl font-semibold">Kebijakan Privasi</h1>
      <h2 className="font-semibold">Data yang kami kumpulkan</h2>
      <p>Nama, nomor telepon/WhatsApp, rentang budget, rencana pembelian, listing yang diminati, dan kode referral mitra bila ada. Kami juga mencatat klik tombol WhatsApp untuk mengukur minat terhadap listing.</p>
      <h2 className="font-semibold">Tujuan penggunaan</h2>
      <p>Menghubungi Anda terkait properti yang diminati, memberikan informasi harga, ketersediaan, dan simulasi KPR, serta mencatat sumber referral.</p>
      <h2 className="font-semibold">Pihak yang dapat mengakses</h2>
      <p>Tim marketing AZAM yang menangani listing Anda, dan mitra yang membawa Anda melalui tautan referralnya (hanya untuk lead miliknya). Nomor Anda tidak ditampilkan di katalog publik.</p>
      <h2 className="font-semibold">Analitik situs</h2>
      <p>Dengan persetujuan Anda, kami memakai Google Analytics 4 untuk mengukur penggunaan situs (halaman yang dibuka, klik tombol WhatsApp, pengiriman formulir). Data yang dikirim ke Google tidak memuat nama, nomor telepon, atau email Anda. Tanpa persetujuan, skrip Google tidak dimuat dan cookie analitik tidak dipasang. Anda dapat mengubah pilihan kapan saja lewat tautan &ldquo;Pengaturan analitik&rdquo; di bagian bawah halaman.</p>
      <h2 className="font-semibold">Hak Anda</h2>
      <p>Anda dapat meminta akses, koreksi, atau penghapusan data dengan menghubungi kontak resmi kami.</p>
    </article>
  );
}
