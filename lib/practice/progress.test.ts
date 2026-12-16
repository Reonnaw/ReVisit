import { describe, expect, it } from "vitest";
import type { PracticeResult } from "@/lib/generated/prisma/enums";
import { practiceProgress } from "./progress";

const attempts = (bab: number, hasil: PracticeResult[]) => hasil.map((value, i) => ({ bab, hasil: value, durasiDetik: 10 * (i + 1) }));

describe("practiceProgress", () => {
  it("menjumlahkan hasil dan rata-rata waktu per bab, urut bab", () => {
    const { babs } = practiceProgress([...attempts(3, ["BISA"]), ...attempts(1, ["BISA", "RAGU", "BELUM"])]);
    expect(babs).toEqual([
      { bab: 1, total: 3, BISA: 1, RAGU: 1, BELUM: 1, rataDetik: 20 },
      { bab: 3, total: 1, BISA: 1, RAGU: 0, BELUM: 0, rataDetik: 10 },
    ]);
  });

  it("memilih bab dengan porsi belum lancar terbesar dan mengabaikan bab yang datanya sedikit", () => {
    const data = [...attempts(1, ["BISA", "BISA", "RAGU"]), ...attempts(2, ["BELUM"]), ...attempts(3, ["BELUM", "RAGU", "BISA"])];
    expect(practiceProgress(data).terlemah?.bab).toBe(3);
  });

  it("tidak menunjuk bab terlemah jika semuanya lancar atau belum ada latihan", () => {
    expect(practiceProgress(attempts(1, ["BISA", "BISA", "BISA"])).terlemah).toBeNull();
    expect(practiceProgress([])).toEqual({ babs: [], terlemah: null });
  });
});
