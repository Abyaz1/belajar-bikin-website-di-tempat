import type { Metadata } from "next";
import Link from "next/link";
import { LANGKAH_CARA_KERJA } from "@/lib/ui/cara-kerja";
import { JalurPemandu } from "@/lib/ui/jalur-pemandu";

export const metadata: Metadata = { title: "Cara kerja" };

// Tab Cara kerja: isi yang sama dengan panduan kunjungan pertama di beranda,
// selalu bisa dibaca ulang.
export default function Page() {
  return (
    <div className="space-y-10">
      <section className="max-w-3xl space-y-4">
        <h1 className="text-display">Cara kerja Astara</h1>
        <p className="text-card font-normal">
          Astara mencatat kondisi fisik pintu masuk, lift, dan toilet fasilitas publik. Setiap catatan membawa foto,
          tanggal foto diambil, dan hasil pemeriksaan keasliannya.
        </p>
      </section>

      <div className="selebar-layar bg-accent">
        <JalurPemandu titik="tanpa" />
        <p className="isi-selebar-layar py-6 text-section">
          <span className="block max-w-[46ch]">
            Kami tidak menyimpan kata &ldquo;aksesibel&rdquo;. Penilaian dihitung menurut kebutuhan Anda, dan kalau
            buktinya belum ada, kami tulis belum tahu.
          </span>
        </p>
      </div>

      <ol className="max-w-3xl border-b-2 border-line-control">
        {LANGKAH_CARA_KERJA.map((l, i) => (
          <li key={l.judul} className="flex gap-4 border-t-2 border-line-control py-6">
            <span
              aria-hidden="true"
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-md bg-brand text-section text-accent"
            >
              {i + 1}
            </span>
            <div className="space-y-1">
              <h2 className="text-section">{l.judul}</h2>
              <p className="text-ink-muted">{l.isi}</p>
            </div>
          </li>
        ))}
      </ol>

      <p>
        Aturan tiap profil terbuka untuk dibaca di <Link href="/profil">aturan penilaian</Link>.
      </p>
    </div>
  );
}
