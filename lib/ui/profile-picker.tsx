/**
 * Pemilih profil, selalu terlihat di L2/L3/L4. `besar` untuk beranda: tiga
 * kartu berikon di bidang kuning.
 *
 * Isinya tautan biasa (`?profil=...`), jadi berganti profil bekerja tanpa
 * JavaScript. Dengan JavaScript, perubahannya diumumkan lewat live region oleh
 * <ProfileAnnouncer> — pergantian di URL yang sama tidak mengubah judul
 * halaman, jadi pengumuman rute bawaan Next.js tidak membacakannya.
 */

import Link from "next/link";
import { PROFILES, type ProfileCode } from "./api/types";
import { PROFILE_TITLE } from "./copy";
import { cx } from "./cx";
import { IconCheck, PROFILE_ICON } from "./icons";

/** Isi penilaian tiap profil dalam tiga kata kunci, untuk kartu besar. */
const YANG_DINILAI: Record<ProfileCode, string> = {
  kursi_roda_manual: "Tangga, ramp, lebar pintu",
  alat_bantu_jalan: "Kruk, walker, tongkat",
  netra: "Jalur pemandu, tepi trotoar",
};

export function ProfilePicker({
  current,
  hrefs,
  besar = false,
}: {
  current: ProfileCode | null;
  hrefs: Record<ProfileCode, string>;
  besar?: boolean;
}) {
  return (
    <nav aria-label="Profil kebutuhan" className="space-y-2">
      {besar ? null : <p className="text-meta font-semibold">Nilai tempat untuk profil:</p>}
      <ul className={besar ? "grid gap-3 md:grid-cols-3 md:gap-4" : "flex flex-wrap gap-2"}>
        {PROFILES.map((p) => {
          const active = p === current;
          const Ikon = PROFILE_ICON[p];
          return (
            <li key={p}>
              <Link
                href={hrefs[p]}
                aria-current={active ? "true" : undefined}
                scroll={false}
                className={cx(
                  "items-center border-2 border-action no-underline transition-colors duration-150",
                  besar ? "flex h-full min-h-24 gap-4 rounded-md px-4 py-3" : "inline-flex min-h-12 gap-2 rounded-md px-4 font-semibold",
                  active ? "bg-action text-surface" : "bg-surface text-ink hover:bg-surface-alt",
                )}
              >
                {besar ? <Ikon /> : active ? <IconCheck /> : null}
                {besar ? (
                  <span className="min-w-0 flex-1">
                    <span className="block text-card">{PROFILE_TITLE[p]}</span>
                    <span className="block text-meta">{YANG_DINILAI[p]}</span>
                  </span>
                ) : (
                  PROFILE_TITLE[p]
                )}
                {besar && active ? (
                  <span className="text-section text-accent">
                    <IconCheck />
                  </span>
                ) : null}
                {active ? <span className="sr-only"> (dipilih)</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
