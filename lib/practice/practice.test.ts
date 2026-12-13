import { describe, expect, it } from "vitest";
import { BLANK, makeCloze } from "./cloze";
import { nextReview } from "./leitner";

describe("nextReview", () => {
  const now = new Date("2026-12-13T00:00:00Z");

  it("menaikkan kotak saat bisa, maksimal kotak 3", () => {
    expect(nextReview(1, "BISA", now)).toEqual({ kotak: 2, jadwalUlang: new Date("2026-12-14T00:00:00Z") });
    expect(nextReview(3, "BISA", now)).toEqual({ kotak: 3, jadwalUlang: new Date("2026-12-16T00:00:00Z") });
  });

  it("menahan kotak saat ragu dan mengembalikan ke kotak 1 saat belum bisa", () => {
    expect(nextReview(2, "RAGU", now).kotak).toBe(2);
    expect(nextReview(3, "BELUM", now)).toEqual({ kotak: 1, jadwalUlang: now });
  });
});

describe("makeCloze", () => {
  it("mengosongkan angka lebih dulu dan membiarkan tanda baca", () => {
    const teks = "Data dikumpulkan melalui wawancara dan observasi terhadap 12 pemilik usaha kecil selama empat minggu.";
    expect(makeCloze(teks)).toEqual({ depan: teks.replace("12", BLANK), jawaban: "12" });
  });

  it("melewati tahun sitasi dan memilih kata terpanjang yang bukan kata umum", () => {
    const teks = "Menurut Sugiyono (2019), penelitian ini memakai metode pengembangan prototipe dengan pemilik usaha.";
    expect(makeCloze(teks)?.jawaban).toBe("pengembangan");
  });

  it("menolak paragraf yang terlalu pendek", () => {
    expect(makeCloze("Paragraf pendek sekali.")).toBeNull();
  });
});
