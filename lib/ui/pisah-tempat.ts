import type { PlaceSummary } from "./api/types";

/**
 * Tempat latihan untuk suite tests/rejection (db/seed/seed_demo.sql). Tidak
 * ditampilkan di beranda, daftar, dan peta, tetapi tetap bisa dipilih di
 * /uji-penolakan dan dibuka langsung lewat URL-nya.
 */
export const ID_TEMPAT_LATIHAN = "11111111-1111-4111-8111-000000000005";

/**
 * Pisahkan tempat asli dari contoh berisi data demonstrasi, supaya hitungan dan
 * ringkasan tidak pernah mencampur keduanya. Tempat latihan dibuang dari kedua
 * kelompok. Urutan asal dipertahankan.
 */
export function pisahkanTempat<T extends Pick<PlaceSummary, "id" | "is_demo_seed">>(
  places: readonly T[],
): { asli: T[]; contoh: T[] } {
  const tampil = places.filter((p) => p.id !== ID_TEMPAT_LATIHAN);
  return {
    asli: tampil.filter((p) => !p.is_demo_seed),
    contoh: tampil.filter((p) => p.is_demo_seed),
  };
}
