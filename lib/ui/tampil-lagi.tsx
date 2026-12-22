"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

/**
 * Tautan "Tampilkan lagi" di ujung daftar bertahap. Tautan biasa ke `?tampil=`,
 * jadi tetap bekerja tanpa JavaScript. Dengan JavaScript, fokus dipindah ke
 * kartu baru pertama: kalau tetap di tautan ini, pengguna papan ketik dan
 * screen reader terlempar melewati semua kartu yang baru muncul.
 */
export function TampilLagi({ href, tampil, tambah }: { href: string | null; tampil: number; tambah: number }) {
  const sebelumnya = useRef(tampil);
  const ditekan = useRef(false);

  useEffect(() => {
    const awal = sebelumnya.current;
    sebelumnya.current = tampil;
    if (!ditekan.current || tampil <= awal) return;
    ditekan.current = false;
    document.getElementById(`tempat-ke-${awal}`)?.focus({ preventScroll: true });
  }, [tampil]);

  if (!href) return null;
  return (
    <Link
      href={href}
      replace
      scroll={false}
      onClick={() => {
        ditekan.current = true;
      }}
      className="flex min-h-12 w-full items-center justify-center rounded-md border-2 border-action bg-surface px-4 font-semibold text-action no-underline hover:bg-surface-alt"
    >
      Tampilkan {tambah} tempat lagi
    </Link>
  );
}
