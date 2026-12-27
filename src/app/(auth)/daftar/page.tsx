import { redirect } from "next/navigation";

// Tautan lama: pendaftaran mitra kini di /daftar-mitra
export default function LegacyRegister() {
  redirect("/daftar-mitra");
}
