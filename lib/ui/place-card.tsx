/**
 * Baris lokasi di beranda dan daftar (L2). Seluruh baris satu sasaran tekan,
 * tanpa tautan bersarang: tautan di judul diregangkan (lihat .card-link).
 */

import Link from "next/link";
import type { PlaceSummary, ProfileCode } from "./api/types";
import { DemoLabel, VerdictBadge } from "./badges";
import { attributeLabel } from "./copy";
import { formatDate } from "./format";

export function PlaceCard({
  place,
  profile,
  href,
  urutan = 0,
  idTautan,
  ringkas = false,
}: {
  place: PlaceSummary;
  profile: ProfileCode;
  href: string;
  urutan?: number;
  /** Sasaran fokus saat daftar bertambah (lihat tampil-lagi.tsx). */
  idTautan?: string;
  /** Beranda: tanpa hitungan dan catatan kondisi. */
  ringkas?: boolean;
}) {
  const c = place.status_counts ?? { terverifikasi: 0, belum_terverifikasi: 0, perlu_ditinjau_ulang: 0 };
  const total = c.terverifikasi + c.belum_terverifikasi + c.perlu_ditinjau_ulang;
  const checked = c.terverifikasi + c.perlu_ditinjau_ulang;

  return (
    // Baris netral. Penilaian dibawa satu penanda saja, yaitu badge: bentuk
    // ikon dan teks dengan nama profil.
    <li className="card-link grid gap-x-8 gap-y-3 border-t-2 border-line-control py-5 md:grid-cols-[1fr_26rem_auto] md:items-center">
      <div className="min-w-0 space-y-1">
        <h3 className="text-section">
          <Link id={idTautan} href={href} className="stretch text-ink no-underline hover:underline">
            {place.name}
          </Link>
        </h3>
        {place.category ? <p className="first-letter:uppercase">{place.category}</p> : null}

        {ringkas ? null : (
          <>
            {checked > 0 ? (
              <p className="text-meta">
                {checked} dari {total} kondisi fisik sudah diperiksa
                {c.perlu_ditinjau_ulang > 0 ? `, ${c.perlu_ditinjau_ulang} di antaranya perlu ditinjau ulang` : ""}.
              </p>
            ) : (
              <p className="text-meta text-ink-muted">Belum ada kondisi fisik yang diperiksa.</p>
            )}

            {/* Kalau belum ada yang diperiksa, daftar ini hanya mengulang kalimat di atas. */}
            {checked > 0 && place.verdict === "belum_dapat_dipastikan" && place.unknown_attributes?.length > 0 ? (
              <p className="text-meta text-ink-muted">
                Belum diketahui untuk profil ini:{" "}
                {place.unknown_attributes.map((a) => attributeLabel(a).toLowerCase()).join(", ")}.
              </p>
            ) : null}

            {place.freshness_notes?.map((n) => (
              <p key={n.attribute_code} className="text-meta text-ink-muted">
                {attributeLabel(n.attribute_code)} terakhir diperiksa {formatDate(n.last_verified_at)}, perlu ditinjau
                ulang.
              </p>
            ))}
          </>
        )}

        {place.is_demo_seed ? <DemoLabel /> : null}
      </div>

      <VerdictBadge key={profile} verdict={place.verdict} profile={profile} stempel={urutan} />
      <span aria-hidden="true" className="panah hidden text-screen md:block">
        ›
      </span>
    </li>
  );
}
