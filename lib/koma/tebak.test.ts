import { describe, expect, it } from "vitest";
import { buatRonde, hurufTerlihat, tebakanBetul } from "./tebak";

const teks = "Data dikumpulkan melalui wawancara dan observasi terhadap 12 pemilik usaha kecil selama empat minggu.";

describe("buatRonde", () => {
  it("menutup satu kata dan teksnya utuh lagi saat kata itu dikembalikan", () => {
    const [ronde] = buatRonde([{ id: "p1", bab: 3, teks }]);
    expect(ronde).toMatchObject({ id: "p1", bab: 3, jawaban: "12" });
    expect(ronde.sebelum + ronde.jawaban + ronde.sesudah).toBe(teks);
  });

  it("memotong konteks paragraf panjang dan melewati paragraf pendek", () => {
    const kata = (n: number) => Array(n).fill("kata").join(" ");
    const rondes = buatRonde([
      { id: "panjang", bab: 1, teks: `${kata(60)} 45 ${kata(60)}` },
      { id: "pendek", bab: 1, teks: "Terlalu pendek." },
    ]);
    expect(rondes).toHaveLength(1);
    expect(rondes[0].sebelum).toMatch(/^… kata/);
    expect(rondes[0].sesudah).toMatch(/kata …$/);
    expect(rondes[0].sebelum.split(" ").length).toBeLessThan(35);
  });

  it("paling banyak delapan ronde dengan urutan dari pengacak", () => {
    let nilai = 100;
    const rondes = buatRonde(Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, bab: 1, teks })), () => nilai--);
    expect(rondes.map(({ id }) => id)).toEqual(["p11", "p10", "p9", "p8", "p7", "p6", "p5", "p4"]);
  });
});

describe("tebakan", () => {
  it("mengabaikan huruf besar dan spasi di ujung", () => {
    expect(tebakanBetul("  Pengembangan ", "pengembangan")).toBe(true);
    expect(tebakanBetul("pengembang", "pengembangan")).toBe(false);
  });

  it("membuka satu huruf per tebakan meleset sampai katanya terbuka", () => {
    expect(hurufTerlihat("prototipe", 0)).toBe("");
    expect(hurufTerlihat("prototipe", 3)).toBe("pro");
    expect(hurufTerlihat("prototipe", 4)).toBeNull();
    expect(hurufTerlihat("12", 1)).toBe("1");
    expect(hurufTerlihat("12", 2)).toBeNull();
  });
});
