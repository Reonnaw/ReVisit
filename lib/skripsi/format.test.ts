import { describe, expect, it } from "vitest";
import { blockKinds, isSubheading, objekLabels, objekTeks, parseObjek, plainText, restyle, subheadingLevel, toSheets } from "./format";

const naskah = [
  { bab: 0, teks: "KATA PENGANTAR" },
  { bab: 0, teks: "Puji syukur." },
  { bab: 1, teks: "PENDAHULUAN" },
  { bab: 1, teks: "1.1 Latar Belakang" },
  { bab: 1, teks: "Isi latar belakang." },
  { bab: 1, teks: "1. Bagaimana pengaruhnya?" },
  { bab: 1, teks: "[Tabel]" },
  { bab: 2, teks: "TINJAUAN PUSTAKA" },
  { bab: 2, teks: "Isi bab dua." },
  { bab: 0, teks: "DAFTAR PUSTAKA" },
  { bab: 0, teks: "KEMENDIKBUD. 2020. Pedoman." },
  { bab: 0, teks: "BADAN PUSAT STATISTIK" },
  { bab: 0, teks: "LAMPIRAN" },
  { bab: 0, teks: "Kuesioner." },
];

describe("blockKinds", () => {
  it("mengenali judul, subjudul, daftar, sisipan, dan entri pustaka", () => {
    expect(blockKinds(naskah)).toEqual([
      "judulBagian",
      "paragraf",
      "judulBab",
      "subjudul",
      "paragraf",
      "daftar",
      "sisipan",
      // "TINJAUAN PUSTAKA" judul bab, bukan awal daftar pustaka.
      "judulBab",
      "paragraf",
      "judulBagian",
      "pustaka",
      "pustaka",
      "judulBagian",
      "paragraf",
    ]);
  });

  it("judul bab hanya paragraf pertama bab; tanda judul dari editor didahulukan", () => {
    expect(blockKinds([{ bab: 1, teks: "Isi." }, { bab: 1, teks: "PENDAHULUAN" }])).toEqual(["paragraf", "paragraf"]);
    expect(blockKinds([{ bab: 1, teks: "", judul: true }, { bab: 1, teks: "SMA NEGERI", judul: false }])).toEqual([
      "judulBab",
      "paragraf",
    ]);
  });
});

describe("toSheets", () => {
  it("memulai halaman baru di setiap bab dan setiap judul bagian", () => {
    const sheets = toSheets(naskah);
    expect(sheets.map(({ bab, title, items }) => [bab, title?.teks ?? null, items.length])).toEqual([
      [0, "KATA PENGANTAR", 1],
      [1, "PENDAHULUAN", 4],
      [2, "TINJAUAN PUSTAKA", 1],
      [0, "DAFTAR PUSTAKA", 2],
      [0, "LAMPIRAN", 1],
    ]);
  });
});

describe("isSubheading", () => {
  it("mengenali subjudul bernomor dan berhuruf", () => {
    expect(["1.1 Latar Belakang", "2.3.1. Teori Belajar", "A. Rumusan Masalah"].every(isSubheading)).toBe(true);
    expect(["1.1 Latar", "2.3.1. Teori", "A. Rumusan"].map(subheadingLevel)).toEqual([2, 3, 2]);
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

describe("restyle", () => {
  const bab = (teks: string[]) => teks.map((t) => ({ bab: 2, teks: t }));

  it("melanjutkan nomor subjudul di bab yang sama", () => {
    expect(restyle(bab(["Teori"]), 0, "subjudul")).toBe("2.1 Teori");
    expect(restyle(bab(["2.1 Teori", "Isi.", "Kerangka"]), 2, "subjudul")).toBe("2.2 Kerangka");
    expect(restyle(bab(["A. Teori", "Kerangka"]), 1, "subjudul")).toBe("B. Kerangka");
    expect(restyle(bab(["2.1 Teori", "Belajar"]), 1, "subsubjudul")).toBe("2.1.1 Belajar");
    expect(restyle(bab(["2.1 Teori", "2.1.1 Belajar", "Motivasi"]), 2, "subsubjudul")).toBe("2.1.2 Motivasi");
  });

  it("melanjutkan nomor daftar dan mengembalikan teks isi tanpa nomor", () => {
    expect(restyle(bab(["1. Satu?", "Dua?"]), 1, "daftar")).toBe("2. Dua?");
    expect(restyle(bab(["a) Satu", "Dua"]), 1, "daftar")).toBe("b) Dua");
    expect(restyle(bab(["Satu"]), 0, "daftar")).toBe("1. Satu");
    expect(restyle(bab(["2.1 Teori Belajar"]), 0, "paragraf")).toBe("Teori Belajar");
    // Tahun di awal kalimat bukan nomor.
    expect(restyle(bab(["2019 adalah tahun awal."]), 0, "paragraf")).toBe("2019 adalah tahun awal.");
  });

  it("judul bagian menjadi kapital; kembali ke isi menjadi huruf kalimat", () => {
    expect(restyle([{ bab: 0, teks: "Kata pengantar" }], 0, "judulBagian")).toBe("KATA PENGANTAR");
    expect(restyle([{ bab: 0, teks: "KATA PENGANTAR" }], 0, "paragraf")).toBe("Kata pengantar");
  });
});

describe("tabel, gambar, dan persamaan", () => {
  const tabel = objekTeks({ jenis: "tabel", judul: "Hasil uji <i>validitas</i>", baris: [["Butir", "r"], ["1", "0,61"]] });
  const blocks = [
    { bab: 2, teks: "TINJAUAN PUSTAKA" },
    { bab: 2, teks: tabel },
    { bab: 2, teks: "Sumber: Data primer (2024)" },
    { bab: 2, teks: objekTeks({ jenis: "persamaan", rumus: "<i>Y</i> = <i>a</i> + <i>bX</i>" }) },
    { bab: 2, teks: tabel },
    { bab: 3, teks: objekTeks({ jenis: "gambar", judul: "Kerangka berpikir", src: "", lebar: 0, tinggi: 0 }) },
    { bab: 3, teks: "Sumber: lanjutan kalimat biasa, bukan di bawah tabel." },
  ];

  it("mengenali jenisnya dan memberi nomor per bab", () => {
    const kinds = blockKinds(blocks);
    expect(kinds).toEqual(["judulBab", "tabel", "sumber", "persamaan", "tabel", "gambar", "sumber"]);
    expect(objekLabels(blocks, kinds)).toEqual([null, "Tabel 2.1", null, "(2.1)", "Tabel 2.2", "Gambar 3.1", null]);
  });

  it("teks polosnya memuat judul dan isi sel untuk pencocokan dan kutipan", () => {
    expect(plainText(tabel)).toBe("Tabel: Hasil uji validitas Butir r 1 0,61");
    expect(plainText("Istilah <i>gadget</i>")).toBe("Istilah gadget");
  });

  it("merapikan isi dari luar", () => {
    expect(parseObjek('{"jenis":"tabel","judul":1,"baris":[["a"],["b","c"],"x"]}')).toEqual({
      jenis: "tabel",
      judul: "",
      baris: [["a", ""], ["b", "c"]],
    });
    expect(parseObjek('{"jenis":"gambar","judul":"G","src":"../rahasia.png","lebar":10,"tinggi":5}')).toMatchObject({ src: "" });
    expect(parseObjek('{"jenis":"lain"}')).toBeNull();
    expect(parseObjek("Paragraf biasa")).toBeNull();
  });
});

describe("restyle dengan huruf berformat", () => {
  it("mempertahankan format saat nomor subjudul diganti", () => {
    const blocks = [{ bab: 2, teks: "Algoritma <i>Naive Bayes</i>" }];
    expect(restyle(blocks, 0, "subjudul")).toBe("2.1 Algoritma <i>Naive Bayes</i>");
    expect(restyle([{ bab: 2, teks: "2.1 Algoritma <i>Naive Bayes</i>" }], 0, "paragraf")).toBe("Algoritma <i>Naive Bayes</i>");
    expect(restyle([{ bab: 0, teks: "Analisis <i>sentiment</i>" }], 0, "judulBagian")).toBe("ANALISIS <i>SENTIMENT</i>");
  });
});
