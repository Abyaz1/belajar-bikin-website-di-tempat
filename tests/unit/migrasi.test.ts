import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { tanpaTransaksi } from '@/scripts/db/berkas-sql.mts';

const FOLDER = path.join(import.meta.dirname, '../../db/migrations');

describe('tanpaTransaksi', () => {
  it('membuang transaksi terluar dan membiarkan blok plpgsql', () => {
    const sql = 'BEGIN;\r\nDO $$\r\nBEGIN\r\n  PERFORM 1;\r\nEND\r\n$$;\r\nCOMMIT;\r\n';
    const hasil = tanpaTransaksi(sql, 'x.sql');
    expect(hasil).not.toMatch(/BEGIN;|COMMIT;/);
    expect(hasil).toContain('BEGIN\r\n  PERFORM 1;');
  });

  it('menolak transaksi yang tidak berpasangan atau lebih dari satu', () => {
    expect(() => tanpaTransaksi('BEGIN;\nselect 1;', 'x.sql')).toThrow('x.sql');
    expect(() => tanpaTransaksi('BEGIN;\nCOMMIT;\nBEGIN;\nCOMMIT;', 'x.sql')).toThrow('x.sql');
  });

  it('berlaku untuk semua migrasi di repo', () => {
    for (const nama of readdirSync(FOLDER)) {
      const sql = tanpaTransaksi(readFileSync(path.join(FOLDER, nama), 'utf8'), nama);
      // COMMIT dengan bentuk lain akan menutup transaksi milik migrate.mts.
      expect(sql, nama).not.toMatch(/^\s*(commit|rollback|start transaction)\b/im);
    }
  });
});
