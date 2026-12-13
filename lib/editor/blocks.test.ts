import { describe, expect, it } from "vitest";
import { type Block, editorReducer, initialEditorState, isSubheading } from "./blocks";

const blocks: Block[] = [
  { key: "a", fromId: "p1", bab: 1, teks: "Satu dua." },
  { key: "b", fromId: "p2", bab: 1, teks: "Tiga empat." },
  { key: "c", fromId: "p3", bab: 2, teks: "Lima." },
];
const start = initialEditorState(blocks);
const texts = (state: ReturnType<typeof editorReducer>) => state.blocks.map((block) => block.teks);

describe("editorReducer", () => {
  it("memecah paragraf di posisi kursor; bagian bawah menjadi paragraf baru", () => {
    const state = editorReducer(start, { type: "split", key: "a", start: 5, end: 5, newKey: "n" });
    expect(state.blocks.slice(0, 2)).toEqual([
      { key: "a", fromId: "p1", bab: 1, teks: "Satu" },
      { key: "n", fromId: null, bab: 1, teks: "dua." },
    ]);
    expect(state.focus).toEqual({ key: "n", offset: 0 });
  });

  it("Enter di awal paragraf menyisipkan paragraf kosong di atasnya", () => {
    const state = editorReducer(start, { type: "split", key: "b", start: 0, end: 0, newKey: "n" });
    expect(state.blocks.map((block) => block.key)).toEqual(["a", "n", "b", "c"]);
    expect(state.blocks[2].fromId).toBe("p2");
  });

  it("Backspace di awal paragraf menggabungkan dengan paragraf atas, bukan lintas bab", () => {
    const merged = editorReducer(start, { type: "mergeBackward", key: "b" });
    expect(texts(merged)).toEqual(["Satu dua. Tiga empat.", "Lima."]);
    expect(merged.focus).toEqual({ key: "a", offset: "Satu dua. ".length });
    expect(editorReducer(start, { type: "mergeBackward", key: "c" })).toBe(start);
  });

  it("menempel beberapa baris sebagai beberapa paragraf", () => {
    const state = editorReducer(start, {
      type: "paste",
      key: "a",
      start: 5,
      end: 8,
      lines: ["X", "Y", "Z"],
      newKeys: ["n1", "n2"],
    });
    expect(texts(state)).toEqual(["Satu X", "Y", "Z.", "Tiga empat.", "Lima."]);
    expect(state.focus).toEqual({ key: "n2", offset: 1 });
  });

  it("menggabungkan ketikan beruntun menjadi satu langkah urung", () => {
    let state = editorReducer(start, { type: "edit", key: "a", teks: "Satu dua. A", now: 0 });
    state = editorReducer(state, { type: "edit", key: "a", teks: "Satu dua. AB", now: 500 });
    state = editorReducer(state, { type: "edit", key: "a", teks: "Satu dua. ABC", now: 5000 });
    state = editorReducer(state, { type: "undo" });
    expect(state.blocks[0].teks).toBe("Satu dua. AB");
    state = editorReducer(state, { type: "undo" });
    expect(state.blocks[0].teks).toBe("Satu dua.");
    state = editorReducer(state, { type: "redo" });
    expect(state.blocks[0].teks).toBe("Satu dua. AB");
  });

  it("menambah bab baru setelah bab terakhir", () => {
    const state = editorReducer(start, { type: "addChapter", newKey: "n" });
    expect(state.blocks.at(-1)).toEqual({ key: "n", fromId: null, bab: 3, teks: "" });
  });
});

describe("isSubheading", () => {
  it("mengenali subjudul bernomor dan berhuruf", () => {
    expect(["1.1 Latar Belakang", "2.3.1. Teori Belajar", "A. Rumusan Masalah"].every(isSubheading)).toBe(true);
  });

  it("tidak menganggap kalimat, daftar bernomor, atau paragraf panjang sebagai subjudul", () => {
    expect(
      [
        "1. Bagaimana pengaruh media terhadap hasil belajar?",
        "1.1 Penelitian ini dilakukan di Bandung.",
        "Latar Belakang",
        `1.1 ${"kata ".repeat(15)}`,
      ].some(isSubheading),
    ).toBe(false);
  });
});
