import { trustConfig } from './config';
import type { ProvenanceCheckResult } from './types';

export interface LatLon {
  lat: number;
  lon: number;
}

/**
 * Radius rata-rata bumi menurut IUGG (R1). Dipakai konsisten di seluruh
 * sistem supaya angka jarak di layar penolakan sama dengan angka di jejak audit.
 * HARUS sama dengan konstanta di trust_haversine_m (202609181301_trust_fungsi.sql).
 */
const EARTH_MEAN_RADIUS_M = 6_371_008.8;

const toRad = (deg: number): number => (deg * Math.PI) / 180;

function assertLatLon(p: LatLon, label: string): void {
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) {
    throw new RangeError(`Koordinat ${label} bukan angka: ${JSON.stringify(p)}`);
  }
  if (p.lat < -90 || p.lat > 90) {
    throw new RangeError(`Lintang ${label} di luar rentang: ${p.lat}`);
  }
  if (p.lon < -180 || p.lon > 180) {
    throw new RangeError(`Bujur ${label} di luar rentang: ${p.lon}`);
  }
}

/** Kapasitas kolom evidence (202609181300_trust_skema.sql). Bukan ambang keputusan. */
const AKURASI_MUAT_KOLOM_M = 99_999.99;     // client_accuracy_m   numeric(7,2)
const JARAK_MUAT_KOLOM_M = 9_999_999.99;    // distance_to_place_m numeric(9,2)

export interface KoordinatKlien {
  lat: number | null;
  lon: number | null;
  accuracyM: number | null;
}

/**
 * Bentuk koordinat kiriman klien. Mengembalikan kalimat galat, atau null kalau sah.
 *
 * Yang ditolak di sini adalah nilai yang tidak mungkin berasal dari perangkat
 * mana pun atau tidak bisa disimpan. Koordinat yang kosong DUA-DUANYA sah
 * bentuknya (urusan C5), dan akurasi yang buruk tapi masuk akal urusan C6.
 */
export function galatBentukKoordinat({ lat, lon, accuracyM }: KoordinatKlien): string | null {
  if ((lat === null) !== (lon === null)) {
    return 'Kolom client_lat dan client_lon harus diisi berpasangan';
  }
  if (lat !== null && (lat < -90 || lat > 90)) {
    return 'Kolom client_lat harus di antara -90 dan 90';
  }
  if (lon !== null && (lon < -180 || lon > 180)) {
    return 'Kolom client_lon harus di antara -180 dan 180';
  }
  if (accuracyM !== null && (accuracyM < 0 || accuracyM > AKURASI_MUAT_KOLOM_M)) {
    return `Kolom client_accuracy_m harus di antara 0 dan ${AKURASI_MUAT_KOLOM_M}`;
  }
  return null;
}

/**
 * Jarak yang bisa disimpan di evidence.distance_to_place_m, atau null.
 *
 * Kolomnya hanya muat sampai sekitar 10.000 km, padahal dua titik di bumi bisa
 * terpisah 20.000 km. Yang tidak muat disimpan NULL, tidak dijepit: angka
 * jepitan akan jadi jarak palsu di tabel yang tidak bisa dikoreksi. Jarak
 * sebenarnya tetap tercatat di measured C7 dan di jejak audit.
 */
export function jarakUntukKolom(distanceM: number | null): number | null {
  return distanceM !== null && distanceM <= JARAK_MUAT_KOLOM_M ? distanceM : null;
}

/**
 * Jarak lingkaran besar antara dua koordinat, dalam meter.
 *
 * Memakai asin(sqrt(h)) dengan penjepit ke 1, bukan atan2. Keduanya setara
 * secara matematis; bentuk ini menghindari NaN ketika galat pembulatan
 * membuat h sedikit melebihi 1 pada dua titik yang berimpit.
 *
 * Bumi dianggap bola. Galatnya di bawah 0,5 persen, yaitu sekitar 0,6 m pada
 * jarak 120 m — jauh di bawah ketelitian GPS ponsel, yang puluhan meter.
 * Vincenty tidak dipakai karena tidak menambah apa pun yang bisa diukur di sini.
 */
export function haversineMeters(a: LatLon, b: LatLon): number {
  assertLatLon(a, 'a');
  assertLatLon(b, 'b');

  const phi1 = toRad(a.lat);
  const phi2 = toRad(b.lat);
  const dPhi = toRad(b.lat - a.lat);
  const dLambda = toRad(b.lon - a.lon);

  const sinPhi = Math.sin(dPhi / 2);
  const sinLambda = Math.sin(dLambda / 2);

  const h =
    sinPhi * sinPhi +
    Math.cos(phi1) * Math.cos(phi2) * sinLambda * sinLambda;

  return 2 * EARTH_MEAN_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * radius_efektif = min(radius_dasar + client_accuracy_m, batas_gagal)
 *
 * Penjepit min(..., 120) WAJIB. Tanpa itu, akurasi 45 m ke atas membuat
 * radius efektif melewati batas gagal, dan dua aturan saling bertabrakan.
 */
export function effectiveRadiusM(accuracyM: number): number {
  if (!Number.isFinite(accuracyM) || accuracyM < 0) {
    throw new RangeError(`client_accuracy_m tidak sah: ${accuracyM}`);
  }
  return Math.min(
    trustConfig.geoBaseRadiusM + accuracyM,
    trustConfig.geoFailRadiusM,
  );
}

export interface C7Input {
  client: LatLon;
  place: LatLon;
  /** client_accuracy_m, sudah lolos C6 (≤ 150). */
  accuracyM: number;
}

export interface C7Output {
  check: ProvenanceCheckResult;
  /** Disimpan ke evidence.distance_to_place_m. */
  distanceM: number;
  effectiveRadiusM: number;
}

/**
 * C7 — jarak ke tempat, bertingkat.
 *
 *   jarak ≤ radius_efektif        → pass
 *   radius_efektif < jarak ≤ 120  → flag  (diterima, ditandai di audit)
 *   jarak > 120                   → fail  (GEO_TOO_FAR)
 *
 * Catatan yang harus bisa dijelaskan ke juri: koordinat ini dinyatakan klien.
 * Pemeriksaan ini tidak membuktikan orangnya ada di sana. Yang dilakukannya
 * adalah menaikkan biaya: pemalsu harus menyiapkan koordinat yang konsisten
 * dengan accuracy, umur fix, timestamp, dan token sesi sekaligus.
 */
export function evaluateC7(input: C7Input): C7Output {
  const distanceRaw = haversineMeters(input.client, input.place);
  const distanceM = Math.round(distanceRaw * 10) / 10;
  const radius = Math.round(effectiveRadiusM(input.accuracyM) * 10) / 10;
  const failRadius = trustConfig.geoFailRadiusM;

  if (distanceM <= radius) {
    return {
      distanceM,
      effectiveRadiusM: radius,
      check: {
        code: 'C7',
        result: 'pass',
        measured: `${distanceM} m`,
        threshold: `${radius} m`,
        reason: null,
      },
    };
  }

  if (distanceM <= failRadius) {
    return {
      distanceM,
      effectiveRadiusM: radius,
      check: {
        code: 'C7',
        result: 'flag',
        measured: `${distanceM} m`,
        threshold: `${radius} m`,
        reason: null,
      },
    };
  }

  return {
    distanceM,
    effectiveRadiusM: radius,
    check: {
      code: 'C7',
      result: 'fail',
      measured: `${distanceM} m`,
      threshold: `${failRadius} m`,
      reason: 'GEO_TOO_FAR',
    },
  };
}
