export const LEAD_STATUS_LABEL: Record<string, string> = {
  new: "Baru", contacted: "Sudah dihubungi", survey: "Survey", booking: "Booking", closed_won: "Closing", closed_lost: "Batal",
};
export const LEAD_STATUS_TONE: Record<string, string> = {
  new: "bg-blue-100 text-blue-800", contacted: "bg-amber-100 text-amber-800", survey: "bg-purple-100 text-purple-800",
  booking: "bg-orange-100 text-orange-800", closed_won: "bg-green-100 text-green-800", closed_lost: "bg-gray-200 text-gray-600",
};
export const LEAD_STATUSES = ["new", "contacted", "survey", "booking", "closed_won", "closed_lost"] as const;

export const COMMISSION_LABEL: Record<string, string> = {
  pending: "Menunggu", approved: "Disetujui", paid: "Dibayar", cancelled: "Dibatalkan",
};
export const COMMISSION_TONE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800", approved: "bg-blue-100 text-blue-800", paid: "bg-green-100 text-green-800", cancelled: "bg-gray-200 text-gray-600",
};

export const CHANNEL_LABEL: Record<string, string> = {
  fb_ads: "Facebook Ads", wa_status: "WhatsApp Status", instagram: "Instagram", tiktok: "TikTok",
};

/** Link referral partner, opsional langsung ke halaman publik tertentu. */
export function referralLink(code: string | null | undefined, to?: string): string {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  if (!code) return `${site}${to ?? "/"}`;
  return `${site}/r/${code}${to ? `?to=${encodeURIComponent(to)}` : ""}`;
}
