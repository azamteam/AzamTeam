import { normalizeWaNumber } from "@/features/whatsapp/build-wa-link";

/** Tautan WA umum (tanpa tracking listing), mis. konsultasi umum ke nomor pusat. */
export default function WhatsAppLink({ number, text, children }: { number: string | null; text: string; children: React.ReactNode }) {
  if (!number) return <span className="text-sm opacity-60">Kontak WhatsApp belum tersedia.</span>;
  return (
    <a href={`https://wa.me/${normalizeWaNumber(number)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"
      className="inline-block rounded-lg bg-navy px-5 py-3 font-semibold text-white">{children}</a>
  );
}
