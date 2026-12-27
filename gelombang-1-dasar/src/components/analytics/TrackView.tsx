"use client";

import { useEffect } from "react";
import { trackEvent, readConsent } from "@/lib/analytics/ga";

/** Event view_item untuk halaman listing. Hanya data listing (bukan data pengunjung). */
export default function TrackView(p: { code: string; name: string; project: string; city: string; price: number }) {
  useEffect(() => {
    // Jika persetujuan baru diberikan setelah halaman terbuka, event ini tidak dikirim ulang (disengaja).
    if (readConsent() !== "granted") return;
    trackEvent("view_item", { currency: "IDR", value: p.price, item_id: p.code, item_name: p.name, item_brand: p.project, item_category: p.city });
  }, [p.code, p.name, p.project, p.city, p.price]);
  return null;
}
