export const rupiah = (n: number | null | undefined) =>
  n == null ? "-" : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

/** Rp166 juta / Rp1,2 miliar, untuk kartu. */
export const rupiahRingkas = (n: number | null | undefined) => {
  if (n == null) return "-";
  if (n >= 1_000_000_000) return `Rp${(n / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} miliar`;
  if (n >= 1_000_000) return `Rp${Math.round(n / 1_000_000).toLocaleString("id-ID")} juta`;
  return rupiah(n);
};

export const tanggal = (d: string | Date | null | undefined) =>
  d ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(d)) : "-";
