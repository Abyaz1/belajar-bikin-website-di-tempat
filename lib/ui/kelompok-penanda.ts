export interface TitikLayar {
  x: number;
  y: number;
  /** Titik dengan golongan berbeda tidak pernah digabung. */
  golongan: string;
}

/**
 * Kelompokkan titik yang akan bertumpuk di layar. Mengembalikan indeks tiap
 * kelompok. Titik masuk ke kelompok pertama yang pusatnya (anggota pertamanya)
 * berjarak kurang dari `jarak` piksel, jadi hasilnya tetap untuk urutan yang sama.
 */
export function kelompokkan(titik: readonly TitikLayar[], jarak: number): number[][] {
  const kelompok: number[][] = [];
  titik.forEach((t, i) => {
    const cocok = kelompok.find(([pusat]) => {
      const p = titik[pusat];
      return p.golongan === t.golongan && Math.hypot(p.x - t.x, p.y - t.y) < jarak;
    });
    if (cocok) cocok.push(i);
    else kelompok.push([i]);
  });
  return kelompok;
}
