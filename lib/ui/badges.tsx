import type { CSSProperties, ReactNode } from "react";
import type { AttributeStatus, ProfileCode, Verdict } from "./api/types";
import { verdictWithProfile } from "./copy";
import { cx } from "./cx";
import { formatDate } from "./format";
import { IconArrowsOpposed, IconCircleDashed, IconClock, IconShield, VERDICT_ICON } from "./icons";

// ── Badge penilaian ─────────────────────────────────────────────────────────
// Satu-satunya tempat warna semantik dipakai. Ikon berbentuk khas + teks +
// NAMA PROFIL: tanpa nama profil, badge terbaca sebagai penilaian mutlak.
// "Belum dapat dipastikan" bergaris putus-putus, sama dengan tepi kartu tempat
// dan penanda peta, supaya pembedanya tetap terbaca tanpa warna.

export const VERDICT_CLASS: Record<Verdict, string> = {
  tidak_dapat_diakses: "text-tidak-ink bg-tidak-fill border-tidak-line",
  dengan_catatan: "text-catatan-ink bg-catatan-fill border-catatan-line",
  dapat_diakses: "text-dapat-ink bg-dapat-fill border-dapat-line",
  belum_dapat_dipastikan: "text-belum-ink bg-belum-fill border-belum-line border-dashed",
};

export function VerdictBadge({
  verdict,
  profile,
  size = "biasa",
  stempel,
}: {
  verdict: Verdict;
  profile: ProfileCode;
  size?: "biasa" | "besar";
  /** Urutan dalam daftar untuk animasi "dicap" saat penilaian dihitung ulang
   *  per profil. Pemanggil memberi `key={profile}` supaya badge dipasang ulang
   *  dan animasinya berjalan lagi tiap ganti profil. */
  stempel?: number;
}) {
  const Icon = VERDICT_ICON[verdict];
  return (
    <span
      style={stempel === undefined ? undefined : ({ "--i": stempel } as CSSProperties)}
      className={cx(
        "inline-flex items-center gap-2 rounded-pill border font-semibold",
        stempel !== undefined && "stempel",
        size === "besar" ? "px-4 py-2 text-card border-2" : "px-3 py-1 text-label",
        VERDICT_CLASS[verdict],
      )}
    >
      <Icon />
      {verdictWithProfile(verdict, profile)}
    </span>
  );
}

// ── Badge status bukti ──────────────────────────────────────────────────────
// Menjawab "seberapa yakin kita", BUKAN "baik atau buruk": karena itu cyan dan
// magenta, tidak pernah hijau atau merah. Hijau di sini akan bertabrakan dengan
// badge penilaian di baris yang sama: atribut terverifikasi bisa berarti
// "tidak ada ramp", yang justru menghasilkan penilaian merah untuk kursi roda.
// Selain warna, tiap status punya ikon dan bentuk tepi sendiri: tepi penuh
// (terverifikasi, bersengketa) atau putus-putus (perlu ditinjau, belum diperiksa).
// Jangan "diperbaiki" jadi hijau.

export function EvidenceBadge({
  status,
  lastVerifiedAt,
  disputed = false,
}: {
  status: AttributeStatus;
  lastVerifiedAt: string | null;
  disputed?: boolean;
}) {
  if (disputed) {
    return (
      <Chip className="border-bukti-sengketa-line bg-bukti-sengketa-fill text-bukti-sengketa-ink">
        <IconArrowsOpposed />
        Bersengketa · Terakhir diperiksa {formatDate(lastVerifiedAt)}
      </Chip>
    );
  }
  if (status === "terverifikasi") {
    return (
      <Chip className="border-bukti-ok-line bg-bukti-ok-fill text-bukti-ok-ink">
        <IconShield />
        Terverifikasi · Diperiksa {formatDate(lastVerifiedAt)}
      </Chip>
    );
  }
  if (status === "perlu_ditinjau_ulang") {
    return (
      <Chip className="border-dashed border-bukti-ok-line bg-transparent text-bukti-ok-ink">
        <IconClock />
        Perlu ditinjau ulang · Terakhir diperiksa {formatDate(lastVerifiedAt)}
      </Chip>
    );
  }
  return (
    <Chip className="border-dashed border-bukti-belum-line bg-transparent text-bukti-belum-ink">
      <IconCircleDashed />
      Belum terverifikasi · Belum pernah diperiksa
    </Chip>
  );
}

function Chip({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 rounded-pill border-2 px-3 py-1 text-label",
        className,
      )}
    >
      {children}
    </span>
  );
}

// ── Label data demonstrasi ──────────────────────────────────────────────────
// Sistem yang menuntut bukti tidak boleh menampilkan klaim tanpa bukti,
// termasuk klaimnya sendiri. Menempel di kartu, baris atribut, dan laporan.

export function DemoLabel({ detail }: { detail?: string }) {
  return (
    <span className="demo-stripe inline-flex items-center rounded-sm bg-demo-bg px-2 py-1 text-label text-demo-ink">
      Data demonstrasi{detail ? `: ${detail}` : ""}
    </span>
  );
}
