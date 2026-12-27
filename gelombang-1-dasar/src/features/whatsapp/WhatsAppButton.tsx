"use client";

import { trackEvent } from "@/lib/analytics/ga";

interface Props {
  href: string;
  listingId: string;
  listingCode?: string;
  className?: string;
  children?: React.ReactNode;
}

function sessionId(): string | null {
  try {
    let id = sessionStorage.getItem("azam_sid");
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem("azam_sid", id);
    }
    return id;
  } catch {
    return null;
  }
}

/** Link wa.me biasa + pencatatan klik (fire-and-forget). Klik tidak berarti pesan terkirim. */
export default function WhatsAppButton({ href, listingId, listingCode, className, children }: Props) {
  function track() {
    trackEvent("whatsapp_click", { listing_code: listingCode });
    try {
      fetch("/api/track/wa-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, sessionId: sessionId() }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* jangan blokir navigasi */
    }
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={track}
      className={className ?? "inline-flex items-center justify-center rounded-lg bg-navy px-5 py-3 font-semibold text-white"}
    >
      {children ?? "Tanya melalui WhatsApp"}
    </a>
  );
}
