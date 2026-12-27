import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "AZAM PROPERTY | Katalog Properti", template: "%s | AZAM PROPERTY" },
  description: "Katalog properti lintas kota dengan informasi harga dan ketersediaan unit yang transparan, plus pendampingan profesional.",
  openGraph: { siteName: "AZAM PROPERTY", locale: "id_ID", type: "website" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#153E75" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${sora.variable}`}>
      <body className="bg-offwhite font-sans text-charcoal antialiased">{children}</body>
    </html>
  );
}
