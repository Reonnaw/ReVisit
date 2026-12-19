import { describe, expect, it } from "vitest";
import { hashText } from "./hash";
import { normalizeText } from "./normalize";

describe("normalizeText", () => {
  it("mengecilkan huruf, merapikan spasi, dan membuang tanda baca", () => {
    expect(normalizeText("  Penelitian   ini, (2024)\nmembahas UMKM. ")).toBe(
      "penelitian ini 2024 membahas umkm",
    );
  });

  it("memisahkan kata yang digabung tanda hubung", () => {
    expect(normalizeText("rata-rata")).toBe("rata rata");
  });

  it("menghasilkan teks kosong untuk paragraf yang hanya berisi tanda baca", () => {
    expect(normalizeText("— ...")).toBe("");
  });
});

describe("hashText", () => {
  it("sama untuk paragraf yang hanya berbeda format penulisan", () => {
    const a = hashText(normalizeText("Data diolah dengan SPSS."));
    const b = hashText(normalizeText("data  diolah dengan spss"));
    expect(a).toBe(b);
  });

  it("berbeda jika ada kata yang berubah", () => {
    expect(hashText("data diolah dengan spss")).not.toBe(
      hashText("data diolah dengan python"),
    );
  });
});
