import { describe, expect, it } from "vitest";
import { kelompokkan } from "./kelompok-penanda";

const t = (x: number, y = 0, golongan = "asli") => ({ x, y, golongan });

describe("kelompokkan", () => {
  it("menggabungkan titik yang bertumpuk dan membiarkan yang berjauhan", () => {
    expect(kelompokkan([t(0), t(10), t(200), t(5, 5)], 44)).toEqual([[0, 1, 3], [2]]);
  });

  it("tidak menggabungkan titik tepat di batas jarak", () => {
    expect(kelompokkan([t(0), t(44)], 44)).toEqual([[0], [1]]);
  });

  it("tidak mencampur tempat asli dengan contoh walau posisinya sama", () => {
    expect(kelompokkan([t(0), t(0, 0, "contoh")], 44)).toEqual([[0], [1]]);
  });

  it("setiap titik masuk tepat satu kelompok", () => {
    const titik = Array.from({ length: 50 }, (_, i) => t((i * 37) % 300, (i * 53) % 300));
    expect(kelompokkan(titik, 44).flat().sort((a, b) => a - b)).toEqual(titik.map((_, i) => i));
  });
});
