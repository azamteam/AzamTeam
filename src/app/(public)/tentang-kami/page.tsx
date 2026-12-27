import type { Metadata } from "next";
export const metadata: Metadata = { title: "Tentang Kami" };

export default function About() {
  return (
    <article className="prose-sm mx-auto max-w-2xl space-y-4">
      <h1 className="font-heading text-2xl font-semibold">Tentang AZAM PROPERTY</h1>
      <p>AZAM PROPERTY adalah agency properti yang membantu calon pembeli menemukan rumah di berbagai kota dengan informasi harga dan ketersediaan yang transparan.</p>
      <p>Seluruh informasi di website ini dikelola dari satu sumber data resmi dan diverifikasi berkala bersama developer. Setiap listing menampilkan tanggal verifikasi harga dan stok terakhir.</p>
      {/* TODO: isi identitas agency (nama badan usaha, alamat kantor, legalitas, kontak resmi) sebelum peluncuran. */}
    </article>
  );
}
