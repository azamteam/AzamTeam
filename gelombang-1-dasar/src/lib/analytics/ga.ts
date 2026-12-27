// Pelacakan GA4 sisi klien. Semua fungsi aman dipanggil kapan saja: tanpa ID valid atau tanpa
// persetujuan pengunjung, tidak ada yang dikirim. Jangan pernah mengirim nama, telepon, atau email.

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const GA_ENABLED = /^G-[A-Z0-9]{4,12}$/.test(GA_ID); // validasi agar aman disisipkan ke skrip inline
export const CONSENT_KEY = "azam_consent";
export const CONSENT_OPEN_EVENT = "azam-consent-open";

export type Consent = "granted" | "denied";

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; [k: string]: unknown };

export function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function writeConsent(v: Consent) {
  try { localStorage.setItem(CONSENT_KEY, v); } catch { /* mode privat: abaikan */ }
}

/** Pastikan gtag() ada (antrean dataLayer) sebelum skrip Google selesai dimuat. */
export function ensureGtag(): (...args: unknown[]) => void {
  const w = window as GtagWindow;
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) {
    w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      (w.dataLayer as unknown[]).push(arguments); // GA4 mengharuskan objek `arguments`, bukan array
    };
  }
  return w.gtag;
}

export function trackEvent(name: string, params: Record<string, string | number | boolean | undefined> = {}) {
  if (typeof window === "undefined" || !GA_ENABLED || readConsent() !== "granted") return;
  ensureGtag()("event", name, params);
}

/** Tolak/cabut persetujuan: hentikan pengiriman dan hapus cookie _ga. */
export function disableGa() {
  if (typeof window === "undefined" || !GA_ENABLED) return;
  (window as GtagWindow)[`ga-disable-${GA_ID}`] = true;
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0].trim();
    if (name === "_ga" || name.startsWith("_ga_")) {
      const host = location.hostname.split(".");
      for (let i = 0; i < host.length - 1; i++) {
        document.cookie = `${name}=; Max-Age=0; path=/; domain=.${host.slice(i).join(".")}`;
      }
      document.cookie = `${name}=; Max-Age=0; path=/`;
    }
  }
}

export function enableGa() {
  if (typeof window === "undefined" || !GA_ENABLED) return;
  (window as GtagWindow)[`ga-disable-${GA_ID}`] = false;
}
