/**
 * Buang BEGIN; dan COMMIT; terluar dari berkas migrasi.
 *
 * Sebagian migrasi membawa transaksinya sendiri. Kalau dikirim apa adanya,
 * COMMIT di dalamnya menutup transaksi milik migrate.mts, sehingga skema bisa
 * tersimpan tanpa tercatat di schema_migrations. Berkasnya tidak diubah karena
 * sudah pernah diterapkan. BEGIN milik blok plpgsql tidak diikuti titik koma.
 */
export function tanpaTransaksi(sql: string, nama: string): string {
  const mulai = sql.match(/^BEGIN;[ \t]*\r?$/gim)?.length ?? 0;
  const selesai = sql.match(/^COMMIT;[ \t]*\r?$/gim)?.length ?? 0;
  if (mulai !== selesai || mulai > 1) {
    throw new Error(`${nama}: harus tanpa transaksi, atau tepat satu BEGIN; dan satu COMMIT;.`);
  }
  return sql.replace(/^(?:BEGIN|COMMIT);[ \t]*\r?$/gim, "");
}
