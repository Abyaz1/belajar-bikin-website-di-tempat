import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import type { PoolClient } from 'pg';
import { trustConfig } from './config';
import type { ApiErrorBody } from './errors';
import { sessionSecret } from './session';

/** Kunci advisory: pembuatan sesi antre satu per satu supaya hitungannya tidak balapan. */
const KUNCI = 72_722_027;

/**
 * Alamat klien dari X-Forwarded-For: entri TERAKHIR, bukan yang pertama.
 *
 * Cloud Run menambahkan alamat asli di ujung daftar, sedangkan entri sebelumnya
 * dikirim klien dan bisa dikarang. Kalau nanti ada load balancer di depan Cloud
 * Run, entri terakhir menjadi milik load balancer dan fungsi ini harus diubah.
 */
export function alamatKlien(xForwardedFor: string | null): string | null {
  const akhir = xForwardedFor?.split(',').at(-1)?.trim() ?? '';
  const alamat = akhir.replace(/^::ffff:(?=\d+\.)/i, '');
  return isIP(alamat) ? alamat : null;
}

/** IPv4 utuh. IPv6 hanya /64, karena satu pelanggan biasanya memegang satu /64 penuh. */
export function jaringan(alamat: string): string {
  if (isIP(alamat) !== 6) return alamat;
  const [kiri, kanan] = alamat.split('%')[0].toLowerCase().split('::');
  const depan = kiri ? kiri.split(':') : [];
  const belakang = kanan ? kanan.split(':') : [];
  const nol = kanan === undefined ? 0 : 8 - depan.length - belakang.length;
  return [...depan, ...Array<string>(Math.max(nol, 0)).fill('0'), ...belakang]
    .slice(0, 4)
    .map((b) => b.replace(/^0+(?=.)/, ''))
    .join(':');
}

/** Hanya pengembangan lokal. Di Cloud Run entri terakhir tidak pernah loopback. */
function loopback(alamat: string): boolean {
  return alamat === '::1' || alamat.startsWith('127.');
}

/**
 * Catat satu sesi baru, atau kembalikan galat 429 kalau jaringan ini sudah
 * mencapai batasnya. Panggil di dalam transaksi yang membuat kontributornya.
 */
export async function catatSesiBaru(c: PoolClient, alamat: string | null): Promise<ApiErrorBody | null> {
  if (alamat && loopback(alamat)) return null;

  // Tanpa alamat yang sah, semuanya berbagi satu jatah: gagal ke arah aman.
  const kunci = createHmac('sha256', sessionSecret())
    .update(`batas-sesi:${alamat ? jaringan(alamat) : 'tidak-dikenal'}`)
    .digest('base64url');

  await c.query('SELECT pg_advisory_xact_lock($1)', [KUNCI]);
  await c.query("DELETE FROM sesi_baru WHERE dibuat_pada <= now() - interval '1 hour'");
  const { rows } = await c.query<{ n: string }>(
    'SELECT count(*)::text AS n FROM sesi_baru WHERE jaringan = $1',
    [kunci],
  );
  const terpakai = Number(rows[0].n);
  if (terpakai >= trustConfig.newSessionsPerHour) {
    return {
      code: 'SESSION_RATE_LIMITED',
      message: 'Terlalu banyak sesi baru dari jaringan ini. Coba lagi dalam satu jam, atau pakai jaringan lain',
      measured: `${terpakai} sesi/jam`,
      threshold: `${trustConfig.newSessionsPerHour} sesi/jam`,
    };
  }
  await c.query('INSERT INTO sesi_baru (jaringan) VALUES ($1)', [kunci]);
  return null;
}
