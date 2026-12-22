import type { Metadata } from "next";
import Link from "next/link";
import { getPlaces } from "@/lib/ui/api/server";
import { PROFILES, VERDICTS, isProfile, type PlaceSummary, type ProfileCode, type Verdict } from "@/lib/ui/api/types";
import { Button } from "@/lib/ui/button";
import { PROFILE_LABEL, VERDICT_LABEL } from "@/lib/ui/copy";
import { cx } from "@/lib/ui/cx";
import { PilihProfilVisual } from "@/lib/ui/pilih-profil";
import { pisahkanTempat } from "@/lib/ui/pisah-tempat";
import { PlaceCard } from "@/lib/ui/place-card";
import { ProfileAnnouncer } from "@/lib/ui/profile-announcer";
import { ProfilePicker } from "@/lib/ui/profile-picker";
import { TampilLagi } from "@/lib/ui/tampil-lagi";

// L2 — daftar tempat (tampilan utama). Tampilan peta tersedia di rute /peta.

/** Pintasan kategori. Nilai `q` sama dengan kategori hasil penyemaian OSM. */
const JENIS: { label: string; q: string }[] = [
  { label: "Semua", q: "" },
  { label: "Kampus", q: "kampus" },
  { label: "Halte", q: "halte" },
  { label: "Fasilitas kesehatan", q: "fasilitas kesehatan" },
];

/** Banyak kartu per langkah: genap, supaya dua kolom di layar lebar terisi rata. */
const LANGKAH = 12;

type Search = Awaited<PageProps<"/tempat">["searchParams"]>;

function parse(sp: Search) {
  const profile = isProfile(sp.profil) ? sp.profil : null;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  // Tautan hitungan di beranda membuka daftar yang sudah disaring menurut penilaian.
  const penilaian = VERDICTS.find((v) => v === sp.penilaian) ?? null;
  const diminta = Number(sp.tampil);
  const tampil = Number.isSafeInteger(diminta) && diminta > LANGKAH ? diminta : LANGKAH;
  return { profile, q, penilaian, tampil };
}

function href(profile: ProfileCode, q: string, penilaian: Verdict | null = null, tampil = LANGKAH) {
  const p = new URLSearchParams({ profil: profile });
  if (q) p.set("q", q);
  if (penilaian) p.set("penilaian", penilaian);
  if (tampil > LANGKAH) p.set("tampil", String(tampil));
  return `/tempat?${p}`;
}

const CHIP = "inline-flex min-h-12 items-center rounded-pill border-2 px-5 font-semibold no-underline";
const CHIP_AKTIF = "border-brand bg-brand text-on-brand";
const CHIP_BIASA = "border-line-control bg-surface text-ink hover:border-brand hover:bg-surface-alt";

export async function generateMetadata({ searchParams }: PageProps<"/tempat">): Promise<Metadata> {
  const { profile } = parse(await searchParams);
  return { title: profile ? `Daftar tempat · ${PROFILE_LABEL[profile]}` : "Daftar tempat" };
}

function summarize(places: PlaceSummary[], profile: ProfileCode): string {
  if (places.length === 0) return `Belum ada tempat untuk dinilai bagi profil ${PROFILE_LABEL[profile]}.`;
  if (places.every((p) => p.verdict === "belum_dapat_dipastikan")) {
    return `${places.length} tempat, semuanya belum dapat dipastikan untuk profil ${PROFILE_LABEL[profile]}. Sebagian besar baru punya lokasi dari OpenStreetMap tanpa bukti kondisi fisik, dan kami tidak menebak.`;
  }
  const parts = VERDICTS.map((v) => {
    const n = places.filter((p) => p.verdict === v).length;
    return n > 0 ? `${n} ${VERDICT_LABEL[v].toLowerCase()}` : null;
  }).filter(Boolean);
  return `Menilai ${places.length} tempat untuk profil ${PROFILE_LABEL[profile]}: ${parts.join(", ")}.`;
}

export default async function Page({ searchParams }: PageProps<"/tempat">) {
  const { profile, q, penilaian, tampil } = parse(await searchParams);

  if (!profile) {
    return (
      <div className="space-y-8">
        <h1 className="text-screen">Daftar tempat</h1>
        <PilihProfilVisual
          hrefs={Object.fromEntries(PROFILES.map((p) => [p, href(p, q, penilaian)])) as Record<ProfileCode, string>}
        />
      </div>
    );
  }

  // Semua hitungan dan ringkasan dari tempat asli. Contoh berisi data demonstrasi
  // mengikuti saringan yang sama, tetapi tampil di bagiannya sendiri.
  const { asli, contoh } = pisahkanTempat(await getPlaces(profile));
  const needle = q.toLowerCase();
  const cariNama = (p: PlaceSummary) => `${p.name} ${p.category ?? ""}`.toLowerCase().includes(needle);
  const cariPenilaian = (p: PlaceSummary) => !penilaian || p.verdict === penilaian;
  const cocokNama = asli.filter(cariNama);
  const places = cocokNama.filter(cariPenilaian);
  const contohCocok = contoh.filter(cariNama).filter(cariPenilaian);
  const terlihat = places.slice(0, tampil);
  const sisa = places.length - terlihat.length;
  const saringanAktif = [
    JENIS.find((j) => j.q && j.q === needle)?.label,
    penilaian ? VERDICT_LABEL[penilaian] : null,
  ].filter(Boolean);
  const summary = summarize(asli, profile);
  const hrefs = Object.fromEntries(PROFILES.map((p) => [p, href(p, q, penilaian)])) as Record<ProfileCode, string>;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h1 className="text-screen">Daftar tempat</h1>
        <ProfilePicker current={profile} hrefs={hrefs} />
        <ProfileAnnouncer profile={profile} message={`Penilaian diperbarui. ${summary}`} />
        <p className="text-meta">{summary}</p>
      </div>

      <form method="get" action="/tempat" role="search" className="flex items-end gap-3">
        <input type="hidden" name="profil" value={profile} />
        {penilaian ? <input type="hidden" name="penilaian" value={penilaian} /> : null}
        <div className="min-w-0 flex-1">
          <label htmlFor="cari" className="block font-semibold">
            Cari nama atau jenis tempat
          </label>
          <input
            id="cari"
            name="q"
            type="search"
            defaultValue={q}
            className="mt-1 block min-h-12 w-full rounded-md border-2 border-line-control px-3"
          />
        </div>
        <Button type="submit" variant="sekunder">
          Cari
        </Button>
      </form>

      {/* Saringan dilipat supaya kartu pertama terjangkau tanpa menggulir jauh di
          HP. Saringan yang aktif disebut di judulnya, jadi tidak pernah tersembunyi. */}
      <details className="group rounded-md border border-line-control bg-surface">
        <summary className="flex min-h-12 list-none items-center justify-between gap-3 rounded-md px-4 py-2 font-semibold [&::-webkit-details-marker]:hidden">
          <span>{saringanAktif.length > 0 ? `Saringan: ${saringanAktif.join(", ")}` : "Saring daftar"}</span>
          <span aria-hidden="true" className="text-section text-ink-muted group-open:rotate-90">
            ›
          </span>
        </summary>
        <div className="space-y-4 border-t border-line p-4">
          {/* Pintasan pencarian per jenis tempat: satu ketukan, tanpa mengetik.
              Hanya tautan ke ?q=, tidak ada yang disimpan di peramban. */}
          <nav aria-label="Pintasan jenis tempat" className="space-y-2">
            <p className="text-meta font-semibold">Jenis tempat</p>
            <ul className="flex flex-wrap gap-2">
              {JENIS.map((j) => {
                const aktif = q.toLowerCase() === j.q;
                return (
                  <li key={j.label}>
                    <Link
                      href={href(profile, j.q, penilaian)}
                      aria-current={aktif ? "true" : undefined}
                      scroll={false}
                      className={cx(CHIP, aktif ? CHIP_AKTIF : CHIP_BIASA)}
                    >
                      {j.label}
                      {aktif ? <span className="sr-only"> (dipilih)</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <nav aria-label="Saring menurut penilaian" className="space-y-2">
            <p className="text-meta font-semibold">Penilaian untuk {PROFILE_LABEL[profile]}</p>
            <ul className="flex flex-wrap gap-2">
              {[null, ...VERDICTS].map((v) => {
                const aktif = v === penilaian;
                const jumlah = v ? cocokNama.filter((p) => p.verdict === v).length : cocokNama.length;
                return (
                  <li key={v ?? "semua"}>
                    <Link
                      href={href(profile, q, v)}
                      aria-current={aktif ? "true" : undefined}
                      scroll={false}
                      className={cx(CHIP, aktif ? CHIP_AKTIF : CHIP_BIASA)}
                    >
                      {v ? VERDICT_LABEL[v] : "Semua"} ({jumlah})
                      {aktif ? <span className="sr-only"> (dipilih)</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </details>

      <section aria-labelledby="judul-daftar" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="judul-daftar" className="text-section">
            {q || penilaian
              ? `${places.length} tempat cocok${q ? ` dengan “${q}”` : ""}${penilaian ? `, ${VERDICT_LABEL[penilaian].toLowerCase()}` : ""}`
              : `${places.length} tempat`}
          </h2>
          <Link href={`/peta?profil=${profile}`} className="inline-flex min-h-12 items-center font-semibold">
            Lihat sebagai peta
          </Link>
        </div>
        {places.length === 0 ? (
          <div className="space-y-2 rounded-md border border-line p-4">
            <p>{q || penilaian ? "Tidak ada tempat yang cocok dengan saringan ini." : "Belum ada tempat di koridor ini."}</p>
            {q || penilaian ? (
              <Link href={href(profile, "")} className="inline-flex min-h-12 items-center">
                Tampilkan semua tempat
              </Link>
            ) : null}
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {terlihat.map((p, i) => (
              <PlaceCard
                key={p.id}
                place={p}
                profile={profile}
                href={`/tempat/${encodeURIComponent(p.id)}?profil=${profile}`}
                urutan={i}
                idTautan={`tempat-ke-${i}`}
              />
            ))}
          </ul>
        )}
        <TampilLagi
          key={`${profile}|${q}|${penilaian}`}
          href={sisa > 0 ? href(profile, q, penilaian, tampil + LANGKAH) : null}
          tampil={terlihat.length}
          tambah={Math.min(sisa, LANGKAH)}
        />
        <p className="text-meta text-ink-muted">
          Lokasi dari <a href="https://www.openstreetmap.org/copyright">© kontributor OpenStreetMap</a>, lisensi ODbL.
        </p>
      </section>

      {contohCocok.length > 0 ? (
        <section aria-labelledby="judul-contoh" className="space-y-4">
          <div className="space-y-2">
            <h2 id="judul-contoh" className="text-section">
              Contoh dengan data demonstrasi ({contohCocok.length})
            </h2>
            <p className="text-meta text-ink-muted">
              Bukan tempat asli dan tidak ikut dihitung di atas. Isinya menunjukkan bentuk laporan yang sudah terisi.
            </p>
          </div>
          <ul className="grid gap-4 md:grid-cols-2">
            {contohCocok.map((p, i) => (
              <PlaceCard
                key={p.id}
                place={p}
                profile={profile}
                href={`/tempat/${encodeURIComponent(p.id)}?profil=${profile}`}
                urutan={terlihat.length + i}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
