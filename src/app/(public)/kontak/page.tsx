import type { Metadata } from "next";
import WhatsAppLink from "@/components/shared/WhatsAppLink";
import { getCentralWa } from "@/features/catalog/queries";

export const revalidate = 300;
export const metadata: Metadata = { title: "Kontak" };

export default async function Contact() {
  const wa = await getCentralWa();
  return (
    <article className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-heading text-2xl font-semibold">Hubungi Kami</h1>
      <p className="text-sm opacity-80">Tim kami siap membantu informasi unit, simulasi KPR, dan jadwal survey lokasi.</p>
      <WhatsAppLink number={wa} text="Halo AZAM PROPERTY, saya ingin bertanya mengenai properti.">Chat WhatsApp AZAM</WhatsAppLink>
      {/* TODO: tambahkan alamat kantor, jam operasional, dan email resmi. */}
    </article>
  );
}
