"use client";

import Script from "next/script";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  GA_ID, GA_ENABLED, CONSENT_OPEN_EVENT, readConsent, writeConsent, ensureGtag, enableGa, disableGa, type Consent,
} from "@/lib/analytics/ga";

/** page_view manual untuk navigasi SPA App Router. */
function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    const qs = search.toString();
    ensureGtag()("event", "page_view", {
      page_path: pathname + (qs ? `?${qs}` : ""),
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname, search]);
  return null;
}

/**
 * GA4 dimuat HANYA setelah pengunjung menyetujui. Sebelum itu tidak ada skrip Google, tidak ada cookie.
 * Dipasang di layout publik saja: /admin, /partner, dan /login tidak pernah dilacak.
 */
export default function Analytics() {
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<Consent | null>(null);
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => {
    const c = readConsent();
    setChoice(c);
    setBannerOpen(c === null);
    setReady(true);
    const open = () => setBannerOpen(true);
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  if (!GA_ENABLED || !ready) return null;

  function decide(c: Consent) {
    writeConsent(c);
    setChoice(c);
    setBannerOpen(false);
    if (c === "granted") enableGa(); else disableGa();
  }

  return (
    <>
      {choice === "granted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">{`
            window.dataLayer = window.dataLayer || [];
            window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
            window['ga-disable-${GA_ID}'] = false;
            gtag('js', new Date());
            gtag('config', '${GA_ID}', { send_page_view: false });
          `}</Script>
          <Suspense fallback={null}><PageViews /></Suspense>
        </>
      )}

      {bannerOpen && (
        <div role="dialog" aria-label="Persetujuan analitik" className="fixed inset-x-0 bottom-0 z-30 border-t bg-white p-4 shadow-lg">
          <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm">
              Kami memakai Google Analytics untuk memahami halaman mana yang berguna. Data bersifat agregat dan tidak berisi nama atau nomor telepon Anda.
              Anda bisa menolak, situs tetap berfungsi penuh. <Link href="/kebijakan-privasi" className="text-navy underline">Selengkapnya</Link>.
            </p>
            <div className="flex gap-2">
              <button onClick={() => decide("denied")} className="rounded-lg bg-offwhite px-4 py-2 text-sm font-semibold">Tolak</button>
              <button onClick={() => decide("granted")} className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white">Terima</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
