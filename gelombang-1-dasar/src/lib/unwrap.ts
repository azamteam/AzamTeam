/** Supabase mengembalikan relasi many-to-one sebagai objek atau array tergantung tipe; ratakan. */
export function unwrap<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}
