import type { PoolClient } from 'pg';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { alamatKlien, catatSesiBaru, jaringan } from '@/lib/trust/batas-sesi';
import { trustConfig } from '@/lib/trust/config';
import { signSession, verifySession } from '@/lib/trust/session';

beforeAll(() => {
  vi.stubEnv('SESSION_SECRET', 'kunci-uji-kunci-uji-kunci-uji-kunci-uji');
});

/** Basis data palsu: hanya menjawab hitungan dan mencatat INSERT. */
function klien(terpakai: number) {
  const masuk: string[] = [];
  const query = vi.fn(async (sql: string, params?: string[]) => {
    if (sql.startsWith('SELECT count')) return { rows: [{ n: String(terpakai) }] };
    if (sql.startsWith('INSERT')) masuk.push(params![0]);
    return { rows: [] };
  });
  return { c: { query } as unknown as PoolClient, masuk, query };
}

describe('alamatKlien', () => {
  it('memakai entri terakhir, karena entri awal bisa dikarang klien', () => {
    expect(alamatKlien('1.1.1.1, 203.0.113.7')).toBe('203.0.113.7');
  });

  it('membuka IPv4 yang dibungkus IPv6 dan menolak yang bukan alamat', () => {
    expect(alamatKlien('::ffff:203.0.113.7')).toBe('203.0.113.7');
    expect(alamatKlien('bukan-alamat')).toBeNull();
    expect(alamatKlien('')).toBeNull();
    expect(alamatKlien(null)).toBeNull();
  });
});

describe('jaringan', () => {
  it('membiarkan IPv4 utuh dan memotong IPv6 ke /64', () => {
    expect(jaringan('203.0.113.7')).toBe('203.0.113.7');
    expect(jaringan('2001:db8:1:2:aaaa::1')).toBe('2001:db8:1:2');
    expect(jaringan('2001:0DB8:0001:0002::9')).toBe('2001:db8:1:2');
    expect(jaringan('2001:db8::1')).toBe('2001:db8:0:0');
  });
});

describe('catatSesiBaru', () => {
  it('mencatat HMAC, tidak pernah alamat aslinya', async () => {
    const k = klien(0);
    expect(await catatSesiBaru(k.c, '203.0.113.7')).toBeNull();
    expect(k.masuk).toHaveLength(1);
    expect(k.masuk[0]).toMatch(/^[\w-]{43}$/);
    expect(JSON.stringify(k.query.mock.calls)).not.toContain('203.0.113.7');
  });

  it('menolak tepat di ambang, dengan nilai terukur, dan tidak mencatat', async () => {
    const batas = trustConfig.newSessionsPerHour;
    expect(await catatSesiBaru(klien(batas - 1).c, '203.0.113.7')).toBeNull();
    const k = klien(batas);
    expect(await catatSesiBaru(k.c, '203.0.113.7')).toMatchObject({
      code: 'SESSION_RATE_LIMITED',
      measured: `${batas} sesi/jam`,
      threshold: `${batas} sesi/jam`,
    });
    expect(k.masuk).toHaveLength(0);
  });

  it('tanpa alamat yang sah tetap dibatasi; hanya loopback yang dilewati', async () => {
    expect(await catatSesiBaru(klien(999).c, null)).not.toBeNull();
    const k = klien(999);
    expect(await catatSesiBaru(k.c, '127.0.0.1')).toBeNull();
    expect(await catatSesiBaru(k.c, '::1')).toBeNull();
    expect(k.query).not.toHaveBeenCalled();
  });
});

describe('cookie sesi', () => {
  const id = '11111111-1111-4111-8111-111111111111';

  it('menerima tanda tangan sendiri dan menolak yang diubah', () => {
    const sah = signSession(id);
    expect(verifySession(sah)).toBe(id);
    expect(verifySession(sah.replace(/^1/, '2'))).toBeNull();
    expect(verifySession(`${id}.salah`)).toBeNull();
    expect(verifySession(id)).toBeNull();
    expect(verifySession(undefined)).toBeNull();
  });
});
