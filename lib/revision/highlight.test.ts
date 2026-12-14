import { describe, expect, it } from "vitest";
import { commentPieces } from "./highlight";

describe("commentPieces", () => {
  const teks = "Data dikumpulkan melalui wawancara dan observasi.";

  it("mengembalikan satu potongan jika tidak ada kutipan", () => {
    expect(commentPieces(teks, [])).toEqual([{ text: teks, marks: [], ids: [], ends: [] }]);
  });

  it("menyorot kutipan di tengah paragraf dan menandai ujungnya", () => {
    expect(commentPieces(teks, [{ id: "a", kutipan: "melalui wawancara" }])).toEqual([
      { text: "Data dikumpulkan ", marks: [], ids: [], ends: [] },
      { text: "melalui wawancara", marks: [], ids: ["a"], ends: ["a"] },
      { text: " dan observasi.", marks: [], ids: [], ends: [] },
    ]);
  });

  it("memisahkan kutipan yang tumpang tindih dan mengabaikan yang tidak ditemukan", () => {
    const pieces = commentPieces(teks, [
      { id: "a", kutipan: "melalui wawancara" },
      { id: "b", kutipan: "wawancara dan" },
      { id: "c", kutipan: "kuesioner" },
    ]);
    expect(pieces.map(({ text, ids, ends }) => [text, ids, ends])).toEqual([
      ["Data dikumpulkan ", [], []],
      ["melalui ", ["a"], []],
      ["wawancara", ["a", "b"], ["a"]],
      [" dan", ["b"], ["b"]],
      [" observasi.", [], []],
    ]);
  });

  it("mencari kutipan di teks polos dan tetap membawa format hurufnya", () => {
    const pieces = commentPieces("Teknik <i>purposive sampling</i> dipakai.", [{ id: "a", kutipan: "sampling dipakai" }]);
    expect(pieces.map(({ text, marks, ids }) => [text, marks, ids])).toEqual([
      ["Teknik ", [], []],
      ["purposive ", ["i"], []],
      ["sampling", ["i"], ["a"]],
      [" dipakai", [], ["a"]],
      [".", [], []],
    ]);
  });
});
