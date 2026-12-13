import { describe, expect, it } from "vitest";
import { buildChangeRows } from "./changes";
import { diffWords } from "./diff";
import { matchParagraphs, similarity } from "./match";
import { hashText, normalizeText } from "./normalize";

const para = (teks: string) => {
  const teksNormal = normalizeText(teks);
  return { teksNormal, hash: hashText(teksNormal) };
};

describe("matchParagraphs", () => {
  const v1 = [
    "Usaha kecil masih mencatat stok barang secara manual di buku tulis.",
    "[Tabel]",
    "Data dikumpulkan melalui wawancara dan observasi terhadap beberapa pemilik usaha kecil.",
    "[Tabel]",
    "Paragraf ini akan dihapus seluruhnya dari draf.",
  ].map(para);

  it("memasangkan paragraf sama, paragraf yang diubah, dan menandai paragraf baru", () => {
    const v2 = [
      "Ruang lingkup penelitian dibatasi pada barang masuk dan keluar.",
      "Usaha kecil masih mencatat stok barang secara manual di buku tulis.",
      "[Tabel]",
      "Data dikumpulkan melalui wawancara dan observasi terhadap 12 pemilik usaha kecil selama 4 minggu.",
      "[Tabel]",
    ].map(para);
    expect(matchParagraphs(v1, v2)).toEqual([null, 0, 1, 2, 3]);
  });

  it("mendahulukan pasangan dari editor walau teksnya berubah total", () => {
    const v2 = [para("Teks yang ditulis ulang tanpa kata yang sama sekali.")];
    expect(matchParagraphs(v1, v2)).toEqual([null]);
    expect(matchParagraphs(v1, v2, [4])).toEqual([4]);
  });

  it("tidak memakai satu paragraf lama untuk dua paragraf baru", () => {
    const sama = "Usaha kecil masih mencatat stok barang secara manual di buku tulis.";
    expect(matchParagraphs(v1, [para(sama), para(sama)], [0, 0])).toEqual([0, null]);
  });

  it("menghitung kemiripan dari kata yang sama", () => {
    expect(similarity("a b c d", "a b c d")).toBe(1);
    expect(similarity("a b c d", "e f g h")).toBe(0);
    expect(similarity("a b", "a c")).toBe(0.5);
  });
});

describe("diffWords", () => {
  it("menandai kata yang dihapus dan ditambah", () => {
    expect(
      diffWords(
        "terhadap beberapa pemilik usaha kecil.",
        "terhadap 12 pemilik usaha kecil selama 4 minggu.",
      ),
    ).toEqual([
      { type: "same", text: "terhadap " },
      { type: "removed", text: "beberapa " },
      { type: "added", text: "12 " },
      { type: "same", text: "pemilik usaha " },
      { type: "removed", text: "kecil." },
      { type: "added", text: "kecil selama 4 minggu." },
    ]);
  });

  it("mengabaikan perbedaan spasi", () => {
    expect(diffWords("satu  dua", "satu dua")).toEqual([{ type: "same", text: "satu dua" }]);
  });
});

describe("buildChangeRows", () => {
  it("menyisipkan paragraf yang dihapus di tempat asalnya", () => {
    const oldParas = [
      { id: "a", bab: 1, teks: "Satu." },
      { id: "b", bab: 1, teks: "Dua." },
      { id: "c", bab: 1, teks: "Tiga." },
    ];
    const rows = buildChangeRows(oldParas, [
      { bab: 1, teks: "Satu.", fromId: "a" },
      { bab: 1, teks: "Tiga lagi.", fromId: "c" },
      { bab: 2, teks: "Empat.", fromId: null },
    ]);
    expect(rows.map((row) => row.kind)).toEqual(["same", "deleted", "modified", "new"]);
  });
});
