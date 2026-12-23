import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/db", () => ({ db: () => Promise.reject(new Error("ECONNREFUSED 10.0.0.5")) }));

import { getPlaces, getProfiles } from "./server";

afterEach(() => vi.restoreAllMocks());

describe("basis data tidak menjawab", () => {
  it("sebab aslinya masuk log, dan pesannya tidak ikut ke galat yang dilempar", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const [baca, code] of [
      [() => getPlaces("netra"), "PLACES_UNAVAILABLE"],
      [() => getProfiles(), "RULES_UNAVAILABLE"],
    ] as const) {
      const galat = await baca().catch((e: unknown) => e);
      expect(galat).toMatchObject({ status: 503, body: { code } });
      expect((galat as Error).message).not.toContain("ECONNREFUSED");
      expect(log).toHaveBeenLastCalledWith(expect.stringContaining(code), expect.objectContaining({ message: "ECONNREFUSED 10.0.0.5" }));
    }
  });
});
