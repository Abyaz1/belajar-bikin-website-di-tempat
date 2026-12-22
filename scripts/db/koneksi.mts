// Koneksi basis data untuk semua skrip CLI, supaya aturan pilih perannya satu.
// Berdiri sendiri karena lib/db hanya boleh dimuat oleh server Next.js.
//
// Dua peran, sengaja tidak saling menggantikan:
//   aplikasi  DATABASE_URL, atau DB_USER lewat Cloud SQL Connector (app_rw).
//   pemilik   DATABASE_URL_PEMILIK, atau DB_USER_PEMILIK lewat Cloud SQL.
// Pemilik tabel bisa mematikan trigger dan RLS, jadi peran yang membuat tabel
// tidak boleh peran yang dipakai aplikasi. Karena itu env pemilik yang kosong
// adalah galat, bukan alasan diam-diam memakai akun aplikasi.
import { Connector, IpAddressTypes } from "@google-cloud/cloud-sql-connector";
import pg from "pg";

export type Peran = "aplikasi" | "pemilik";

function envWajib(nama: string): string {
  const nilai = process.env[nama]?.trim();
  if (!nilai) throw new Error(`Env ${nama} belum diisi; lihat .env.example.`);
  return nilai;
}

export async function buatKlien(peran: Peran): Promise<{ klien: pg.Client; tutup: () => Promise<void> }> {
  const akhiran = peran === "pemilik" ? "_PEMILIK" : "";
  const url = process.env[`DATABASE_URL${akhiran}`]?.trim();
  if (url) {
    const klien = new pg.Client({ connectionString: url });
    return { klien, tutup: () => klien.end() };
  }
  if (!process.env.CLOUD_SQL_CONNECTION_NAME?.trim()) {
    throw new Error(`Env DATABASE_URL${akhiran} belum diisi; lihat .env.example.`);
  }
  // DATABASE_URL mengarah ke tempat lain; jangan sampai migrasi mendarat di
  // Cloud SQL sementara aplikasinya memakai basis data lokal.
  if (peran === "pemilik" && process.env.DATABASE_URL?.trim()) {
    throw new Error("DATABASE_URL terisi tetapi DATABASE_URL_PEMILIK kosong; isi keduanya supaya menuju basis data yang sama.");
  }

  const user = envWajib(`DB_USER${akhiran}`);
  const password = envWajib(`DB_PASSWORD${akhiran}`);
  const database = envWajib("DB_NAME");
  const connector = new Connector();
  const klien = new pg.Client({
    ...(await connector.getOptions({
      instanceConnectionName: envWajib("CLOUD_SQL_CONNECTION_NAME"),
      ipType: IpAddressTypes.PUBLIC,
    })),
    user,
    password,
    database,
  });
  return {
    klien,
    tutup: async () => {
      await klien.end();
      connector.close();
    },
  };
}
