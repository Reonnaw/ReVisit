import { describe, expect, it } from "vitest";
import { type Block, editorReducer, initialEditorState, prepareBlocks } from "./blocks";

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

  it("menambah bab baru dengan kolom judul, sebelum bagian akhir", () => {
    const withPustaka = initialEditorState([...blocks, { key: "d", fromId: "p4", bab: 0, teks: "DAFTAR PUSTAKA", judul: true }]);
    const state = editorReducer(withPustaka, { type: "addChapter", newKeys: ["j", "n"] });
    expect(state.blocks.map((block) => block.key)).toEqual(["a", "b", "c", "j", "n", "d"]);
    expect(state.blocks[3]).toEqual({ key: "j", fromId: null, bab: 3, teks: "", judul: true });
    expect(state.focus).toEqual({ key: "j", offset: 0 });
  });

  it("menambah bagian awal sebelum bab pertama dan bagian akhir di ujung", () => {
    const awal = editorReducer(start, { type: "addSection", judul: "ABSTRAK", position: "awal", newKeys: ["j", "n"] });
    expect(awal.blocks.slice(0, 2)).toEqual([
      { key: "j", fromId: null, bab: 0, teks: "ABSTRAK", judul: true },
      { key: "n", fromId: null, bab: 0, teks: "" },
    ]);
    expect(awal.focus).toEqual({ key: "n", offset: 0 });
    const akhir = editorReducer(start, { type: "addSection", judul: "LAMPIRAN", position: "akhir", newKeys: ["j", "n"] });
    expect(akhir.blocks.at(-2)?.teks).toBe("LAMPIRAN");
  });

  it("menyisipkan bagian sesuai urutan pedoman", () => {
    const naskah = initialEditorState([
      { key: "abs", fromId: null, bab: 0, teks: "ABSTRAK", judul: true },
      { key: "a", fromId: null, bab: 1, teks: "Isi." },
      { key: "lam", fromId: null, bab: 0, teks: "LAMPIRAN", judul: true },
    ]);
    const kata = editorReducer(naskah, { type: "addSection", judul: "KATA PENGANTAR", position: "awal", newKeys: ["j", "n"] });
    expect(kata.blocks.map(({ key }) => key)).toEqual(["j", "n", "abs", "a", "lam"]);
    const pustaka = editorReducer(naskah, { type: "addSection", judul: "DAFTAR PUSTAKA", position: "akhir", newKeys: ["j", "n"] });
    expect(pustaka.blocks.map(({ key }) => key)).toEqual(["abs", "a", "j", "n", "lam"]);
  });

  it("tidak menggabungkan isi ke judul; Enter di judul membuka paragraf di bawahnya", () => {
    const titled = initialEditorState([
      { key: "j", fromId: null, bab: 1, teks: "PENDAHULUAN", judul: true },
      { key: "a", fromId: "p1", bab: 1, teks: "Satu." },
    ]);
    expect(editorReducer(titled, { type: "mergeBackward", key: "a" })).toBe(titled);
    expect(editorReducer(titled, { type: "mergeForward", key: "j" })).toBe(titled);

    const split = editorReducer(titled, { type: "split", key: "j", start: 3, end: 3, newKey: "n" });
    expect(split.blocks.map((block) => block.teks)).toEqual(["PENDAHULUAN", "", "Satu."]);
    expect(split.focus).toEqual({ key: "n", offset: 0 });
    // Paragraf kosong di bawah judul hilang dengan Backspace, kursor kembali ke judul.
    const removed = editorReducer(split, { type: "mergeBackward", key: "n" });
    expect(removed.blocks.map((block) => block.key)).toEqual(["j", "a"]);
    expect(removed.focus).toEqual({ key: "j", offset: "PENDAHULUAN".length });
  });

  it("mengganti teks dan tanda judul sebagai satu langkah urung", () => {
    const state = editorReducer(start, { type: "set", key: "a", teks: "1.1 Satu dua", judul: false });
    expect(state.blocks[0]).toMatchObject({ teks: "1.1 Satu dua", judul: false });
    expect(state.focus).toEqual({ key: "a", offset: "1.1 Satu dua".length });
    expect(editorReducer(state, { type: "undo" }).blocks[0].teks).toBe("Satu dua.");
  });
});

describe("prepareBlocks", () => {
  it("mengenali judul dari teks dan memberi bab tanpa judul kolom judul kosong", () => {
    let n = 0;
    const prepared = prepareBlocks(
      [
        { key: "a", fromId: "p1", bab: 0, teks: "KATA PENGANTAR" },
        { key: "b", fromId: "p2", bab: 1, teks: "PENDAHULUAN" },
        { key: "c", fromId: "p3", bab: 1, teks: "Isi." },
        { key: "d", fromId: "p4", bab: 2, teks: "Isi bab dua." },
      ],
      () => `baru${++n}`,
    );
    expect(prepared.map(({ key, judul }) => [key, judul])).toEqual([
      ["a", true],
      ["b", true],
      ["c", false],
      ["baru1", true],
      ["d", false],
    ]);
  });
});

describe("editorReducer dengan format huruf dan sisipan", () => {
  const rich = initialEditorState([
    { key: "a", fromId: "p1", bab: 1, teks: "Metode <i>naive bayes</i> dipakai." },
    { key: "b", fromId: "p2", bab: 1, teks: "Kalimat <b>dua</b>." },
    { key: "t", fromId: "p3", bab: 1, teks: '{"jenis":"tabel","judul":"Uji","baris":[["a"]]}' },
  ]);

  it("memotong di tengah huruf miring tanpa merusak tagnya", () => {
    const state = editorReducer(rich, { type: "split", key: "a", start: 13, end: 13, newKey: "n" });
    expect(texts(state).slice(0, 2)).toEqual(["Metode <i>naive</i>", "<i>bayes</i> dipakai."]);
  });

  it("menghitung posisi kursor dari teks polos saat menggabung dan menempel", () => {
    const merged = editorReducer(rich, { type: "mergeBackward", key: "b" });
    expect(texts(merged)[0]).toBe("Metode <i>naive bayes</i> dipakai. Kalimat <b>dua</b>.");
    expect(merged.focus).toEqual({ key: "a", offset: 28 });
    const pasted = editorReducer(rich, { type: "paste", key: "b", start: 8, end: 8, lines: ["<b> tag"], newKeys: [] });
    expect(texts(pasted)[1]).toBe("Kalimat &lt;b> tag<b>dua</b>.");
    expect(pasted.focus).toEqual({ key: "b", offset: 15 });
  });

  it("tabel tidak bisa digabung, dan Enter di tabel membuka paragraf baru di bawahnya", () => {
    expect(editorReducer(rich, { type: "mergeBackward", key: "t" })).toBe(rich);
    const state = editorReducer(rich, { type: "split", key: "t", start: 0, end: 0, newKey: "n" });
    expect(state.blocks.map((block) => block.key)).toEqual(["a", "b", "t", "n"]);
  });

  it("menyisipkan blok setelah paragraf tertentu", () => {
    const block = { key: "g", fromId: null, bab: 1, teks: "" };
    const state = editorReducer(rich, { type: "insert", after: "a", blocks: [block], focus: { key: "g", offset: 0 } });
    expect(state.blocks.map(({ key }) => key)).toEqual(["a", "g", "b", "t"]);
    expect(editorReducer(rich, { type: "insert", after: "x", blocks: [block], focus: null })).toBe(rich);
  });
});

describe("addPustaka", () => {
  it("membuat DAFTAR PUSTAKA jika belum ada, sebelum LAMPIRAN", () => {
    const naskah = initialEditorState([
      { key: "a", fromId: null, bab: 1, teks: "Isi." },
      { key: "lam", fromId: null, bab: 0, teks: "LAMPIRAN", judul: true },
    ]);
    const state = editorReducer(naskah, { type: "addPustaka", entries: ["Sugiyono. (2019). <i>Metode</i>."], newKeys: ["t", "e"] });
    expect(texts(state)).toEqual(["Isi.", "DAFTAR PUSTAKA", "Sugiyono. (2019). <i>Metode</i>.", "LAMPIRAN"]);
  });

  it("melewati entri yang sudah ada, membuang baris kosong, lalu mengurutkan abjad", () => {
    const naskah = initialEditorState([
      { key: "a", fromId: null, bab: 1, teks: "Isi." },
      { key: "t", fromId: null, bab: 0, teks: "DAFTAR PUSTAKA", judul: true },
      { key: "s", fromId: "p9", bab: 0, teks: "Sugiyono. (2019). <i>Metode</i>." },
      { key: "k", fromId: null, bab: 0, teks: "" },
    ]);
    const state = editorReducer(naskah, {
      type: "addPustaka",
      entries: ["Sugiyono. (2019). Metode.", "Arikunto, S. (2010). Prosedur.", "Arikunto, S. (2010). Prosedur."],
      newKeys: ["x", "y", "z"],
    });
    expect(texts(state)).toEqual(["Isi.", "DAFTAR PUSTAKA", "Arikunto, S. (2010). Prosedur.", "Sugiyono. (2019). <i>Metode</i>."]);
    expect(state.blocks[3].fromId).toBe("p9");
    const same = editorReducer(state, { type: "addPustaka", entries: ["Sugiyono. (2019). Metode."], newKeys: ["q"] });
    expect(same).toBe(state);
  });
});
