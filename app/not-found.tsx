import type { Metadata } from "next";
import { ButtonLink } from "@/lib/ui/button";
import { JalurPemandu } from "@/lib/ui/jalur-pemandu";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

// Halaman 404 untuk seluruh situs, termasuk tempat atau atribut yang tidak ada
// (notFound() di rute mana pun jatuh ke sini). Tetap di dalam kepala dan kaki
// halaman, dengan dua jalan kembali.
export default function NotFound() {
  return (
    <div className="space-y-8">
      <h1 className="text-hero">Halaman tidak ditemukan</h1>
      <div className="selebar-layar">
        <JalurPemandu />
      </div>
      <p className="max-w-[62ch]">
        Alamat ini tidak cocok dengan halaman atau tempat mana pun di Astara. Tautannya mungkin salah ketik, atau tempat
        itu belum ada di data kami.
      </p>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/tempat">Buka daftar tempat</ButtonLink>
        <ButtonLink href="/" variant="sekunder">
          Kembali ke beranda
        </ButtonLink>
      </div>
    </div>
  );
}
