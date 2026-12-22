"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PRODUCT_NAME } from "./brand";
import { cx } from "./cx";

/**
 * Tanda merek: pintu dengan centang, kuning di atas hitam. `terbalik` untuk
 * latar hitam. Dekoratif, nama produk selalu tertulis di sebelahnya.
 */
function BrandMark({ terbalik = false }: { terbalik?: boolean }) {
  const kotak = terbalik ? "var(--color-accent)" : "var(--color-brand)";
  const garis = terbalik ? "var(--color-brand)" : "var(--color-accent)";
  return (
    <svg viewBox="0 0 32 32" width="2.5rem" height="2.5rem" aria-hidden="true" focusable="false" className="shrink-0">
      <rect width="32" height="32" rx="4" fill={kotak} />
      <path d="M11 25V9.5A1.5 1.5 0 0 1 12.5 8h7A1.5 1.5 0 0 1 21 9.5V25" fill="none" stroke={garis} strokeWidth="2.25" strokeLinejoin="round" />
      <path d="M8 25h16" stroke={garis} strokeWidth="2.25" strokeLinecap="round" />
      <path d="m13 16.5 2.25 2.25L19.5 14" fill="none" stroke={garis} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// `pendek` tampil di layar sempit. Beranda tidak jadi tab: merek di kiri sudah menuju ke sana.
// Aturan penilaian ada di kaki halaman.
const TAB: { href: string; label: string; pendek: string; aktif: (p: string) => boolean }[] = [
  { href: "/tempat", label: "Daftar tempat", pendek: "Tempat", aktif: (p) => p.startsWith("/tempat") },
  { href: "/peta", label: "Peta", pendek: "Peta", aktif: (p) => p.startsWith("/peta") },
  { href: "/cara-kerja", label: "Cara kerja", pendek: "Cara kerja", aktif: (p) => p.startsWith("/cara-kerja") },
];

/**
 * Kepala halaman: kiri merek, kanan tab teks (yang aktif bergaris bawah tebal).
 * Satu baris navigasi saja, tanpa tombol ajakan terpisah. Di halaman peta ia
 * menjadi panel berbingkai yang melayang di atas peta layar penuh.
 */
export function SiteHeader() {
  const path = usePathname() ?? "/";
  const diPeta = path === "/peta";

  return (
    <header className={cx("z-[1100] pt-3", diPeta ? "fixed inset-x-0 top-0 px-3 md:px-6 md:pt-4" : "relative")}>
      <div
        className={cx(
          "mx-auto grid max-w-6xl grid-cols-1 items-center md:grid-cols-[auto_1fr] md:gap-x-4",
          diPeta ? "rounded-lg border-2 border-line-control bg-surface px-3 py-1 md:px-4 md:py-2" : "px-3 md:px-6",
        )}
      >
        <Link href="/" className="merek inline-flex min-h-12 items-center gap-3 text-section text-ink no-underline">
          <BrandMark />
          {PRODUCT_NAME}
        </Link>

        <nav aria-label="Navigasi utama">
          <ul className="flex gap-4 md:justify-end md:gap-6">
            {TAB.map((t) => {
              const aktif = t.aktif(path);
              return (
                <li key={t.href}>
                  <Link
                    href={t.href}
                    aria-current={aktif ? "page" : undefined}
                    className={cx(
                      "flex min-h-12 items-center whitespace-nowrap border-b-4 border-t-4 border-t-transparent transition-colors duration-150 text-body no-underline",
                      aktif ? "border-b-action font-bold text-ink" : "border-b-transparent font-semibold text-ink hover:border-b-line",
                    )}
                  >
                    <span className="md:hidden">{t.pendek}</span>
                    <span className="hidden md:inline">{t.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

/**
 * Kaki halaman: latar hitam, teks putih. Tidak tampil di
 * halaman peta: di sana peta memenuhi layar dan atribusinya ada di peta.
 */
export function SiteFooter() {
  const path = usePathname() ?? "/";
  if (path === "/peta") return null;
  const TAUTAN = "text-on-brand underline underline-offset-2 hover:decoration-2";
  return (
    <footer className="on-brand mt-16 bg-brand text-on-brand">
      <div className="mx-auto grid max-w-6xl gap-8 px-3 py-10 text-meta md:grid-cols-[2fr_1fr] md:px-6">
        <div className="space-y-3">
          <p className="flex items-center gap-3 text-card font-bold">
            <BrandMark terbalik />
            {PRODUCT_NAME}
          </p>
          <p className="max-w-md">
            Kondisi fisik fasilitas publik, berbukti foto, tanggal, dan hasil pemeriksaan keaslian. Dinilai menurut
            kebutuhan Anda.
          </p>
        </div>
        <nav aria-label="Tautan kaki halaman" className="space-y-3">
          <p className="font-bold">Tentang</p>
          <ul className="space-y-2">
            <li><Link className={TAUTAN} href="/profil">Aturan penilaian</Link></li>
            <li><Link className={TAUTAN} href="/cara-kerja">Cara kerja</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-on-brand/20">
        <div className="mx-auto max-w-6xl px-3 py-4 md:px-6">
          <p className="max-w-[72ch] text-label font-normal">
            Daftar lokasi bersumber dari{" "}
            <a className={TAUTAN} href="https://www.openstreetmap.org/copyright">© kontributor OpenStreetMap</a>,
            dilisensikan ODbL. Kondisi fisik tiap lokasi berasal dari kontribusi berfoto yang lolos pemeriksaan.
          </p>
        </div>
      </div>
    </footer>
  );
}
