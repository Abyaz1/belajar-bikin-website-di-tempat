import type { CSSProperties } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { getPlaces } from "@/lib/ui/api/server";
import { PROFILES, VERDICTS, isProfile, type PlaceSummary, type ProfileCode } from "@/lib/ui/api/types";
import { DemoLabel, VERDICT_CLASS, VerdictBadge } from "@/lib/ui/badges";
import { COOKIE_PANDUAN } from "@/lib/ui/cara-kerja";
import { PROFILE_LABEL, VERDICT_LABEL } from "@/lib/ui/copy";
import { cx } from "@/lib/ui/cx";
import { IconSearch, VERDICT_ICON } from "@/lib/ui/icons";
import { PanduanAwal } from "@/lib/ui/panduan-awal";
import { pisahkanTempat } from "@/lib/ui/pisah-tempat";
import { ProfilePicker } from "@/lib/ui/profile-picker";

// L1 beranda, arah desain 1b "Daftar dulu": jawabannya terbaca sebelum peta
// dibuka. Satu kolom pencarian, hitungan penilaian untuk profil yang aktif
// (tiap hitungan membuka daftar yang sudah disaring), lalu beberapa tempat.
// Kunjungan pertama menampilkan sapaan panduan singkat.

const BANYAK_TEMPAT = 3;

/** Tempat yang paling banyak kondisi fisiknya sudah diperiksa tampil lebih dulu. */
function diperiksa(p: PlaceSummary): number {
  return (p.status_counts?.terverifikasi ?? 0) + (p.status_counts?.perlu_ditinjau_ulang ?? 0);
}

function daftarHref(profile: ProfileCode, penilaian?: string) {
  const p = new URLSearchParams({ profil: profile });
  if (penilaian) p.set("penilaian", penilaian);
  return `/tempat?${p}`;
}

export default async function Page({ searchParams }: PageProps<"/">) {
  const raw = (await searchParams).profil;
  const profile = isProfile(raw) ? raw : PROFILES[0];
  const sudahPanduan = (await cookies()).get(COOKIE_PANDUAN)?.value === "1";

  let places: PlaceSummary[] = [];
  let gagal = false;
  try {
    places = await getPlaces(profile);
  } catch {
    gagal = true;
  }

  // Hitungan hanya dari tempat asli, sama dengan hitungan di /tempat. Contoh
  // boleh ikut di "Mulai dari sini" karena laporannya terisi, dengan label.
  const { asli, contoh } = pisahkanTempat(places);
  const hitung = (v: (typeof VERDICTS)[number]) => asli.filter((p) => p.verdict === v).length;
  const teratas = [...asli, ...contoh].sort((a, b) => diperiksa(b) - diperiksa(a)).slice(0, BANYAK_TEMPAT);
  const hrefs = Object.fromEntries(PROFILES.map((p) => [p, `/?profil=${p}`])) as Record<ProfileCode, string>;

  return (
    <>
      <div className="space-y-12 md:space-y-16">
        <section className="space-y-6 rounded-lg bg-bukti-ok-fill px-5 py-8 md:px-10 md:py-12">
          <h1 style={{ "--i": 0 } as CSSProperties} className="masuk text-hero text-ink">
            Mau ke mana hari ini?
          </h1>
          <p style={{ "--i": 1 } as CSSProperties} className="masuk max-w-xl text-body text-ink-muted">
            Kondisi fisik tempat di koridor UNPAD Dipatiukur, berbukti foto.
          </p>
          <form
            method="get"
            action="/tempat"
            role="search"
            aria-label="Cari tempat"
            style={{ "--i": 2 } as CSSProperties}
            className="masuk flex max-w-2xl flex-col gap-2 rounded-lg border border-line-control bg-surface p-2 sm:flex-row sm:items-center"
          >
            <input type="hidden" name="profil" value={profile} />
            <label className="block min-w-0 flex-1 rounded-md px-3 py-1">
              <span className="block text-label font-normal text-ink-muted">Cari tempat</span>
              <input
                name="q"
                type="search"
                placeholder="Nama tempat atau jenisnya"
                className="block min-h-12 w-full bg-transparent text-body text-ink placeholder:text-ink-muted"
              />
            </label>
            <button
              type="submit"
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-pill bg-action px-6 font-semibold text-on-brand hover:opacity-90"
            >
              <IconSearch />
              Cari
            </button>
          </form>
        </section>

        <section aria-labelledby="judul-ringkasan" className="space-y-5">
          <div className="space-y-4">
            <h2 id="judul-ringkasan" className="text-display text-ink">
              {gagal ? "Data tempat belum dapat dimuat" : `${asli.length} tempat di koridor ini`}
            </h2>
            {contoh.length > 0 ? (
              <p className="text-meta text-ink-muted">
                Tidak termasuk {contoh.length} tempat contoh berisi data demonstrasi.
              </p>
            ) : null}
            <ProfilePicker current={profile} hrefs={hrefs} />
          </div>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {VERDICTS.map((v) => {
              const Ikon = VERDICT_ICON[v];
              return (
                <li key={v}>
                  <Link
                    href={daftarHref(profile, v)}
                    className={cx(
                      "flex h-full min-h-12 flex-col gap-2 rounded-lg border-2 p-4 no-underline hover:opacity-90",
                      VERDICT_CLASS[v],
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Ikon />
                      <span className="text-display leading-none">{hitung(v)}</span>
                    </span>
                    <span className="text-label">
                      {VERDICT_LABEL[v]}
                      <span className="sr-only"> untuk {PROFILE_LABEL[profile]}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="judul-tempat" className="space-y-4">
          <h2 id="judul-tempat" className="text-section">
            Mulai dari sini
          </h2>
          {teratas.length === 0 ? (
            <p className="rounded-lg border border-line bg-surface p-6 text-meta text-ink-muted">
              {gagal ? "Coba muat ulang halaman ini sebentar lagi." : "Belum ada tempat di koridor ini."}
            </p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {teratas.map((p, i) => (
                <li
                  key={p.id}
                  className="card-link flex items-center justify-between gap-4 rounded-lg border border-line-control bg-surface p-4"
                >
                  <div className="min-w-0 space-y-2">
                    <h3 className="text-card">
                      <Link
                        href={`/tempat/${encodeURIComponent(p.id)}?profil=${profile}`}
                        className="stretch text-ink no-underline hover:underline"
                      >
                        {p.name}
                      </Link>
                    </h3>
                    {p.category ? <p className="text-meta text-ink-muted">{p.category}</p> : null}
                    <VerdictBadge key={profile} verdict={p.verdict} profile={profile} stempel={i} />
                    {p.is_demo_seed ? (
                      <div>
                        <DemoLabel />
                      </div>
                    ) : null}
                  </div>
                  <span aria-hidden="true" className="panah text-section text-ink-muted">
                    ›
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href={daftarHref(profile)} className="inline-flex min-h-12 items-center gap-2 font-semibold">
            Lihat semua tempat <span aria-hidden="true" className="panah">›</span>
          </Link>
        </section>
      </div>

      {/* Di luar wadah berjarak: dialog tertutup tetap dihitung sebagai saudara
          oleh space-y dan akan menambah celah di atas kaki halaman. */}
      <PanduanAwal terbuka={!sudahPanduan} profilAktif={profile} />
    </>
  );
}
