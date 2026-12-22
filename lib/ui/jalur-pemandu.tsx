import { useId } from "react";
import { cx } from "./cx";

/**
 * Pita ubin pemandu selebar layar, gambar khas Astara. Artinya mengikuti ubin
 * sungguhan: ubin garis berarti "jalan terus", ubin titik berarti "berhenti
 * atau hati-hati". Jadi titik hanya dipakai di persimpangan pilihan (beranda)
 * dan di laporan yang mencatat hambatan atau catatan.
 * Dekoratif: maknanya selalu tertulis juga di sebelahnya.
 */

const UBIN = 96;
const JAJAR = [12, 36, 60, 84];
const DASAR = "var(--color-accent)";

export function JalurPemandu({
  baris = 1,
  titik = "tengah",
  className,
}: {
  /** Banyak baris ubin, masing-masing 96px. */
  baris?: 1 | 2;
  titik?: "tengah" | "tanpa";
  className?: string;
}) {
  const id = useId();
  const tinggi = UBIN * baris;
  return (
    <svg aria-hidden="true" focusable="false" width="100%" height={tinggi} className={cx("block", className)}>
      <defs>
        <pattern id={`${id}-garis`} width={UBIN} height={UBIN} patternUnits="userSpaceOnUse">
          <rect width={UBIN} height={UBIN} fill={DASAR} stroke="var(--color-ubin-nat)" strokeWidth="2" />
          {[10, 31, 52, 73].map((y) => (
            <g key={y}>
              <rect x="8" y={y + 3} width="80" height="11" rx="5.5" fill="var(--color-ubin-gelap)" />
              <rect x="8" y={y} width="80" height="11" rx="5.5" fill="var(--color-ubin-terang)" />
            </g>
          ))}
        </pattern>
        <pattern id={`${id}-titik`} width={UBIN} height={UBIN} patternUnits="userSpaceOnUse">
          <rect width={UBIN} height={UBIN} fill={DASAR} stroke="var(--color-ubin-nat)" strokeWidth="2" />
          {JAJAR.flatMap((x) =>
            JAJAR.map((y) => (
              <g key={`${x}-${y}`}>
                <circle cx={x} cy={y + 3} r="7.5" fill="var(--color-ubin-gelap)" />
                <circle cx={x} cy={y} r="7.5" fill="var(--color-ubin-terang)" />
              </g>
            )),
          )}
        </pattern>
      </defs>
      {/* Berpangkal di tengah layar, supaya ubin titik selalu utuh dan sejajar. */}
      <svg x="50%" overflow="visible">
        <rect x={-UBIN * 30} width={UBIN * 60} height={tinggi} fill={`url(#${id}-garis)`} />
        {titik === "tengah" ? <rect x={-UBIN} width={UBIN * 2} height={tinggi} fill={`url(#${id}-titik)`} /> : null}
      </svg>
    </svg>
  );
}
