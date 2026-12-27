"use client";

import { GA_ENABLED, CONSENT_OPEN_EVENT } from "@/lib/analytics/ga";

/** Tautan footer untuk membuka kembali pilihan analitik. Tidak tampil bila GA4 tidak dikonfigurasi. */
export default function CookieSettingsButton() {
  if (!GA_ENABLED) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))} className="underline-offset-2 hover:underline">
      Pengaturan analitik
    </button>
  );
}
