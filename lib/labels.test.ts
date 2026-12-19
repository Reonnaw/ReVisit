import { describe, expect, it } from "vitest";
import { formatRelatif } from "./labels";

describe("formatRelatif", () => {
  const now = new Date("2026-12-20T10:00:00Z");
  const lalu = (menit: number) => formatRelatif(new Date(now.getTime() - menit * 60_000), now);

  it("memilih satuan menit, jam, lalu hari", () => {
    expect(lalu(5)).toBe("5 menit yang lalu");
    expect(lalu(180)).toBe("3 jam yang lalu");
    expect(lalu(3 * 1440)).toBe("3 hari yang lalu");
  });
});
