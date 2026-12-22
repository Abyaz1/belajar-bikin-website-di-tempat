import type { CSSProperties } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { getPlaces } from "@/lib/ui/api/server";
import { PROFILES, VERDICTS, isProfile, type PlaceSummary, type ProfileCode } from "@/lib/ui/api/types";
import { Button } from "@/lib/ui/button";
import { COOKIE_PANDUAN } from "@/lib/ui/cara-kerja";
import { PROFILE_LABEL, VERDICT_LABEL } from "@/lib/ui/copy";
import { IconSearch, VERDICT_ICON } from "@/lib/ui/icons";
import { JalurPemandu } from "@/lib/ui/jalur-pemandu";
import { PanduanAwal } from "@/lib/ui/panduan-awal";
import { pisahkanTempat } from "@/lib/ui/pisah-tempat";
import { PlaceCard } from "@/lib/ui/place-card";
import { ProfilePicker } from "@/lib/ui/profile-picker";

// L1 beranda, arah desain "Jalur pemandu": tanya tujuan, pilih profil di atas
// ubin pemandu, lalu jawabannya. Hitungan penilaian hanya tampil kalau memang
// ada isinya; selama semua tempat belum dapat dipastikan, satu kalimat jujur
// menggantikan empat kotak angka. Kunjungan pertama menampilkan sapaan singkat.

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

  // Hitungan hanya dari tempat asli, sama dengan hitungan di /tempat. Selama
  // belum ada tempat asli yang diperiksa, satu contoh ikut tampil (berlabel)
  // supaya pengunjung melihat bentuk laporan yang terisi.
  const { asli, contoh } = pisahkanTempat(places);
  const hitung = (v: (typeof VERDICTS)[number]) => asli.filter((p) => p.verdict === v).length;
  const semuaBelum = asli.length > 0 && hitung("belum_dapat_dipastikan") === asli.length;
  const urut = (daftar: PlaceSummary[]) => [...daftar].sort((a, b) => diperiksa(b) - diperiksa(a));
  const perluContoh = !asli.some((p) => diperiksa(p) > 0);
  const teratas = [...(perluContoh ? urut(contoh).slice(0, 1) : []), ...urut(asli)].slice(0, BANYAK_TEMPAT);
  const hrefs = Object.fromEntries(PROFILES.map((p) => [p, `/?profil=${p}`])) as Record<ProfileCode, string>;

  return (
    <>
      <section className="grid gap-6 pb-8 md:grid-cols-[1.2fr_1fr] md:items-end md:gap-12 md:pb-10">
        <h1 style={{ "--i": 0 } as CSSProperties} className="masuk text-hero">
          Mau ke mana hari&nbsp;ini?
        </h1>
        <div className="space-y-6">
          <p style={{ "--i": 1 } as CSSProperties} className="masuk text-card font-normal">
            Kondisi fisik tempat di koridor UNPAD Dipatiukur, berbukti foto.
          </p>
          <form
            method="get"
            action="/tempat"
            role="search"
            aria-label="Cari tempat"
            style={{ "--i": 2 } as CSSProperties}
            className="masuk space-y-2"
          >
            <input type="hidden" name="profil" value={profile} />
            <label htmlFor="cari" className="block font-bold">
              Cari nama atau jenis tempat
            </label>
            <div className="flex gap-2">
              <input
                id="cari"
                name="q"
                type="search"
                className="block min-h-14 w-full min-w-0 flex-1 rounded-md border-2 border-line-control bg-surface px-4"
              />
              <Button type="submit" large>
                <IconSearch />
                Cari
              </Button>
            </div>
          </form>
        </div>
      </section>

      <section aria-labelledby="judul-profil" className="selebar-layar bg-accent">
        <JalurPemandu baris={1} className="md:hidden" />
        <JalurPemandu baris={2} className="hidden md:block" />
        <div className="isi-selebar-layar space-y-4 pb-10 pt-8 md:pb-12">
          <h2 id="judul-profil" className="text-display">
            Nilai tempat untuk siapa?
          </h2>
          <ProfilePicker besar current={profile} hrefs={hrefs} />
        </div>
      </section>

      <section aria-labelledby="judul-ringkasan" className="space-y-6 pt-12 md:pt-16">
        <div className="space-y-3">
          <h2 id="judul-ringkasan" className="text-display">
            {gagal
              ? "Data tempat belum dapat dimuat"
              : semuaBelum
                ? `${asli.length} tempat, belum ada yang pasti`
                : `${asli.length} tempat di koridor ini`}
          </h2>
          {gagal ? (
            <p>Coba muat ulang halaman ini sebentar lagi.</p>
          ) : semuaBelum ? (
            <p className="max-w-[62ch]">
              Semuanya belum dapat dipastikan untuk {PROFILE_LABEL[profile]}.{" "}
              {perluContoh
                ? "Kami baru punya lokasinya, belum bukti kondisinya, dan kami tidak menebak."
                : "Sebagian kondisinya sudah diperiksa, tetapi buktinya belum cukup, dan kami tidak menebak."}
              {perluContoh && contoh.length > 0 ? " Tempat contoh di bawah menunjukkan tampilan saat buktinya sudah ada." : null}
            </p>
          ) : asli.length > 0 ? (
            <ul className="flex flex-wrap gap-x-8">
              {VERDICTS.filter((v) => hitung(v) > 0).map((v) => {
                const Ikon = VERDICT_ICON[v];
                return (
                  <li key={v}>
                    <Link href={daftarHref(profile, v)} className="inline-flex min-h-12 items-center gap-2 font-bold">
                      <Ikon />
                      {hitung(v)} {VERDICT_LABEL[v].toLowerCase()}
                      <span className="sr-only"> untuk {PROFILE_LABEL[profile]}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        {teratas.length === 0 ? (
          gagal ? null : <p>Belum ada tempat di koridor ini.</p>
        ) : (
          <ul className="border-b-2 border-line-control">
            {teratas.map((p, i) => (
              <PlaceCard
                key={p.id}
                place={p}
                profile={profile}
                href={`/tempat/${encodeURIComponent(p.id)}?profil=${profile}`}
                urutan={i}
                ringkas
              />
            ))}
          </ul>
        )}
        <Link href={daftarHref(profile)} className="inline-flex min-h-12 items-center gap-2 font-bold">
          Lihat semua tempat <span aria-hidden="true" className="panah">›</span>
        </Link>
      </section>

      <PanduanAwal terbuka={!sudahPanduan} profilAktif={profile} />
    </>
  );
}
