import { describe, expect, it } from "vitest";
import { ID_TEMPAT_LATIHAN, pisahkanTempat } from "./pisah-tempat";

const t = (id: string, is_demo_seed: boolean) => ({ id, is_demo_seed });

describe("pisahkanTempat", () => {
  it("memisahkan tempat asli dari contoh dan mempertahankan urutan", () => {
    const hasil = pisahkanTempat([t("d1", true), t("a1", false), t("d2", true), t("a2", false)]);
    expect(hasil.asli.map((p) => p.id)).toEqual(["a1", "a2"]);
    expect(hasil.contoh.map((p) => p.id)).toEqual(["d1", "d2"]);
  });

  it("membuang tempat latihan apa pun penanda demonya", () => {
    expect(pisahkanTempat([t(ID_TEMPAT_LATIHAN, true)])).toEqual({ asli: [], contoh: [] });
    expect(pisahkanTempat([t(ID_TEMPAT_LATIHAN, false)])).toEqual({ asli: [], contoh: [] });
  });

  it("tidak mengubah larik masukan", () => {
    const masukan = [t(ID_TEMPAT_LATIHAN, true), t("a1", false)];
    pisahkanTempat(masukan);
    expect(masukan).toHaveLength(2);
  });

  it("menerima daftar kosong", () => {
    expect(pisahkanTempat([])).toEqual({ asli: [], contoh: [] });
  });
});
