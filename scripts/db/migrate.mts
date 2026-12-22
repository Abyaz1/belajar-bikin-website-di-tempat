/**
 * Terapkan migrasi SQL di db/migrations/ yang belum pernah dijalankan, urut nama
 * berkas. Satu-satunya jalan migrasi, untuk Postgres lokal, CI, dan Cloud SQL.
 *
 *   npm run db:migrate
 *   npm run db:migrate -- --siapkan-peran   juga beri app_rw login memakai
 *                                           APP_RW_PASSWORD
 *
 * Tersambung sebagai pemilik tabel (DATABASE_URL_PEMILIK atau DB_USER_PEMILIK),
 * bukan sebagai peran aplikasi. Lihat scripts/db/koneksi.mts.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { tanpaTransaksi } from "./berkas-sql.mts";
import { buatKlien } from "./koneksi.mts";

const FOLDER = path.join(import.meta.dirname, "..", "..", "db", "migrations");
const PERAN_APLIKASI = "app_rw";
// Kunci advisory Postgres supaya dua orang tidak menerapkan migrasi bersamaan.
const KUNCI = 72_722_026;

const siapkanPeran = process.argv.includes("--siapkan-peran");
const sandi = process.env.APP_RW_PASSWORD;
if (siapkanPeran && !sandi) {
  // Sengaja tanpa nilai bawaan: kata sandi bawaan adalah kata sandi yang lupa diganti.
  throw new Error("--siapkan-peran membutuhkan env APP_RW_PASSWORD.");
}

const { klien, tutup } = await buatKlien("pemilik");
try {
  await klien.connect();
  const { rows: siapa } = await klien.query<{ peran: string; ada_skema: boolean }>(
    "select current_user as peran, to_regclass('public.evidence') is not null as ada_skema",
  );
  if (siapa[0].peran === PERAN_APLIKASI) {
    throw new Error(`Migrasi tidak boleh dijalankan sebagai ${PERAN_APLIKASI}; peran aplikasi tidak boleh memiliki tabel.`);
  }

  await klien.query("select pg_advisory_lock($1)", [KUNCI]);
  await klien.query(
    "create table if not exists schema_migrations (nama text primary key, diterapkan_pada timestamptz not null default now())",
  );
  const sudah = new Set(
    (await klien.query<{ nama: string }>("select nama from schema_migrations")).rows.map((b) => b.nama),
  );
  if (sudah.size === 0 && siapa[0].ada_skema) {
    throw new Error(
      "Skemanya sudah ada tetapi tidak tercatat di schema_migrations, kemungkinan dibuat scripts/setup_db.sh lama. " +
        "Buat basis data baru lalu ulangi, atau catat sendiri migrasi yang sudah diterapkan ke tabel itu.",
    );
  }

  const berkas = (await readdir(FOLDER)).filter((nama) => nama.endsWith(".sql")).sort();
  let jumlah = 0;
  for (const nama of berkas) {
    if (sudah.has(nama)) continue;
    const sql = tanpaTransaksi(await readFile(path.join(FOLDER, nama), "utf8"), nama);
    await klien.query("begin");
    try {
      await klien.query(sql);
      await klien.query("insert into schema_migrations (nama) values ($1)", [nama]);
      await klien.query("commit");
    } catch (galat) {
      await klien.query("rollback");
      throw new Error(`Migrasi ${nama} gagal: ${(galat as Error).message}`, { cause: galat });
    }
    console.log(`diterapkan: ${nama}`);
    jumlah++;
  }
  console.log(jumlah ? `${jumlah} migrasi diterapkan.` : "Tidak ada migrasi baru.");

  if (siapkanPeran && sandi) {
    // ALTER ROLE tidak menerima parameter, jadi sandinya dikutip oleh pg.
    await klien.query(`alter role ${PERAN_APLIKASI} login password ${klien.escapeLiteral(sandi)}`);
    console.log(`Peran ${PERAN_APLIKASI} bisa login.`);
  }

  // RLS tidak berlaku untuk superuser maupun BYPASSRLS. Diperiksa, bukan
  // dipaksa: mengubah atribut ini butuh superuser, yang tidak ada di Cloud SQL.
  const { rows: hak } = await klien.query<{ longgar: boolean }>(
    "select rolsuper or rolbypassrls or rolcreaterole as longgar from pg_roles where rolname = $1",
    [PERAN_APLIKASI],
  );
  if (hak[0]?.longgar) {
    throw new Error(`Peran ${PERAN_APLIKASI} punya hak superuser, BYPASSRLS, atau CREATEROLE; append-only tidak berlaku. Cabut dulu.`);
  }
} finally {
  await tutup();
}
