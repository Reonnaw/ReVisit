import { describe, expect, it } from "vitest";
import { escapeInline, parseInline, plainInline, sliceInline, toMarkup, upperInline } from "./inline";

describe("format huruf di teks paragraf", () => {
  it("membaca tag dan menyusunnya kembali", () => {
    const teks = "Teknik <i>purposive sampling</i> dan <b>H<sub>2</sub>O</b>";
    expect(parseInline(teks)).toEqual([
      { text: "Teknik ", marks: [] },
      { text: "purposive sampling", marks: ["i"] },
      { text: " dan ", marks: [] },
      { text: "H", marks: ["b"] },
      { text: "2", marks: ["b", "sub"] },
      { text: "O", marks: ["b"] },
    ]);
    expect(toMarkup(parseInline(teks))).toBe("Teknik <i>purposive sampling</i> dan <b>H</b><b><sub>2</sub></b><b>O</b>");
    expect(plainInline(teks)).toBe("Teknik purposive sampling dan H2O");
  });

  it("spasi di tepi diletakkan di luar tag dan run yang sama digabung", () => {
    expect(toMarkup([{ text: "a ", marks: ["i"] }, { text: "b", marks: ["i"] }, { text: " c", marks: [] }])).toBe("<i>a b</i> c");
    expect(toMarkup([{ text: " miring ", marks: ["i"] }])).toBe(" <i>miring</i> ");
  });

  it("teks yang berbentuk tag tetap teks", () => {
    const teks = escapeInline("tag <b> membuat huruf tebal, p < 0,05");
    expect(teks).toBe("tag &lt;b> membuat huruf tebal, p < 0,05");
    expect(plainInline(teks)).toBe("tag <b> membuat huruf tebal, p < 0,05");
  });

  it("memotong berdasarkan posisi teks polos tanpa merusak format", () => {
    const teks = "Metode <i>naive bayes</i> dipakai";
    expect(sliceInline(teks, 0, 12)).toBe("Metode <i>naive</i>");
    expect(sliceInline(teks, 13)).toBe("<i>bayes</i> dipakai");
  });

  it("mengubah huruf kapital tanpa mengubah tag", () => {
    expect(upperInline("penerapan <i>machine learning</i>")).toBe("PENERAPAN <i>MACHINE LEARNING</i>");
  });
});
