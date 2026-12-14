import { Document, HeadingLevel, ImageRun, Math as WordMath, MathRun, Packer, Paragraph, Table, TableCell, TableRow, TextRun } from "docx";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { toRoman } from "../labels";
import { buildDraftDocx } from "./export";
import { objekTeks } from "../skripsi/format";
import { chapterNumber, detectFileKind, DocxError, parseDocx, PLACEHOLDER, romanToNumber } from "./parse";

// PNG 1x1 piksel
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

async function buildDocx(children: (Paragraph | Table)[]) {
  const buffer = await Packer.toBuffer(new Document({ sections: [{ children }] }));
  return new Uint8Array(buffer);
}

const heading = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_1 });

describe("chapterNumber", () => {
  it.each([
    ["BAB I PENDAHULUAN", 1],
    ["Bab IV Hasil dan Pembahasan", 4],
    ["BAB 2 TINJAUAN PUSTAKA", 2],
    ["DAFTAR PUSTAKA", null],
    ["Bab ini menjelaskan", null],
  ])("%s -> %s", (text, expected) => {
    expect(chapterNumber(text)).toBe(expected);
  });

  it("membaca angka romawi dengan pengurangan", () => {
    expect(romanToNumber("IX")).toBe(9);
    expect(romanToNumber("XIV")).toBe(14);
  });
});

describe("detectFileKind", () => {
  it("mengenali docx, pdf, dan doc dari byte awalnya", () => {
    expect(detectFileKind(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0]))).toBe("zip");
    expect(detectFileKind(new TextEncoder().encode("%PDF-1.7"))).toBe("pdf");
    expect(detectFileKind(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))).toBe("doc");
    expect(detectFileKind(new TextEncoder().encode("halo"))).toBe("unknown");
  });
});

describe("parseDocx", () => {
  it("membagi paragraf per bab, membaca tabel, dan mengganti gambar serta rumus dengan penanda", async () => {
    const bytes = await buildDocx([
      new Paragraph("Kata pengantar."),
      heading("BAB I PENDAHULUAN"),
      new Paragraph("Latar   belakang penelitian."),
      new Paragraph(""),
      new Table({ rows: [new TableRow({ children: [new TableCell({ children: [new Paragraph("isi sel")] })] })] }),
      heading("BAB II TINJAUAN PUSTAKA"),
      new Paragraph({ children: [new TextRun("Rumus luas: "), new WordMath({ children: [new MathRun("p×l")] })] }),
      new Paragraph({ children: [new ImageRun({ type: "png", data: PNG, transformation: { width: 1, height: 1 } })] }),
      heading("DAFTAR PUSTAKA"),
      new Paragraph("Sumber pertama."),
    ]);

    expect(await parseDocx(bytes)).toEqual([
      { bab: 0, teks: "Kata pengantar." },
      { bab: 1, teks: "PENDAHULUAN" },
      { bab: 1, teks: "Latar belakang penelitian." },
      { bab: 1, teks: objekTeks({ jenis: "tabel", judul: "", baris: [["isi sel"]] }) },
      { bab: 2, teks: "TINJAUAN PUSTAKA" },
      { bab: 2, teks: `Rumus luas: ${PLACEHOLDER.rumus}` },
      { bab: 2, teks: PLACEHOLDER.gambar },
      { bab: 0, teks: "DAFTAR PUSTAKA" },
      { bab: 0, teks: "Sumber pertama." },
    ]);
  });

  it("membaca judul bab dari Heading 1 kedua setelah BAB n", async () => {
    const bytes = await buildDocx([heading("BAB II"), heading("Tinjauan Pustaka"), new Paragraph("Isi.")]);
    expect(await parseDocx(bytes)).toEqual([
      { bab: 2, teks: "TINJAUAN PUSTAKA" },
      { bab: 2, teks: "Isi." },
    ]);
  });

  it("menomori bab berurutan jika judul tidak memakai pola BAB n", async () => {
    const bytes = await buildDocx([
      heading("Pendahuluan"),
      new Paragraph("Satu."),
      heading("Metode"),
      new Paragraph("Dua."),
    ]);
    expect(await parseDocx(bytes)).toEqual([
      { bab: 1, teks: "PENDAHULUAN" },
      { bab: 1, teks: "Satu." },
      { bab: 2, teks: "METODE" },
      { bab: 2, teks: "Dua." },
    ]);
  });

  it("membaca huruf miring, tebal, subskrip, keterangan tabel dan gambar, serta menyimpan gambar", async () => {
    const bytes = await buildDocx([
      heading("BAB II TINJAUAN PUSTAKA"),
      new Paragraph({
        children: [new TextRun("Metode "), new TextRun({ text: "naive bayes", italics: true }), new TextRun(" untuk H"), new TextRun({ text: "2", subScript: true }), new TextRun("O.")],
      }),
      new Paragraph({ children: [new TextRun({ text: "2.1 Kerangka Teori", bold: true })] }),
      new Paragraph("Tabel 2.1 Hasil uji validitas"),
      new Table({
        rows: [
          new TableRow({ children: ["Butir", "r"].map((text) => new TableCell({ children: [new Paragraph(text)] })) }),
          new TableRow({ children: ["1", "0,61"].map((text) => new TableCell({ children: [new Paragraph(text)] })) }),
        ],
      }),
      new Paragraph({ children: [new ImageRun({ type: "png", data: PNG, transformation: { width: 1, height: 1 } })] }),
      new Paragraph("Gambar 2.1 Kerangka berpikir"),
    ]);
    const saved: number[] = [];
    const paragraphs = await parseDocx(bytes, {
      onImage: async (image) => {
        saved.push(image.length);
        return { src: `${"a".repeat(40)}.png`, lebar: 1, tinggi: 1 };
      },
    });
    expect(paragraphs).toEqual([
      { bab: 2, teks: "TINJAUAN PUSTAKA" },
      { bab: 2, teks: "Metode <i>naive bayes</i> untuk H<sub>2</sub>O." },
      { bab: 2, teks: "2.1 Kerangka Teori" },
      { bab: 2, teks: objekTeks({ jenis: "tabel", judul: "Hasil uji validitas", baris: [["Butir", "r"], ["1", "0,61"]] }) },
      { bab: 2, teks: objekTeks({ jenis: "gambar", judul: "Kerangka berpikir", src: `${"a".repeat(40)}.png`, lebar: 1, tinggi: 1 }) },
    ]);
    expect(saved).toEqual([PNG.length]);
  });

  it("menolak file yang bukan docx dan dokumen tanpa teks", async () => {
    await expect(parseDocx(new TextEncoder().encode("bukan zip"))).rejects.toBeInstanceOf(DocxError);
    await expect(parseDocx(await buildDocx([heading("BAB I")]))).rejects.toBeInstanceOf(DocxError);
  });
});

describe("buildDraftDocx", () => {
  const cover = { judul: "Pengaruh Media Belajar", nama: "Siti Aminah", nim: "2101234" };
  const naskah = [
    { bab: 0, teks: "KATA PENGANTAR" },
    { bab: 0, teks: "Puji syukur." },
    { bab: 1, teks: "PENDAHULUAN" },
    { bab: 1, teks: "1.1 Latar Belakang" },
    { bab: 1, teks: "Latar belakang." },
    { bab: 1, teks: "1. Bagaimana pengaruhnya?" },
    { bab: 1, teks: "Istilah <i>e-learning</i> dan rumus berikut." },
    { bab: 1, teks: objekTeks({ jenis: "persamaan", rumus: "<i>Y</i> = <i>a</i> + <i>bX</i>" }) },
    { bab: 1, teks: objekTeks({ jenis: "tabel", judul: "Data <i>pretest</i>", baris: [["Kelas", "Nilai"], ["A", "70"]] }) },
    { bab: 1, teks: "Sumber: Data primer" },
    { bab: 4, teks: PLACEHOLDER.tabel },
    { bab: 0, teks: "DAFTAR PUSTAKA" },
    { bab: 0, teks: "Sumber pertama." },
  ];

  async function documentXml(bytes: Uint8Array) {
    return (await JSZip.loadAsync(bytes)).file("word/document.xml")!.async("string");
  }

  it("menghasilkan file yang terbaca ulang dengan bab yang sama, tanpa halaman judul dan daftar isi", async () => {
    expect(await parseDocx(await buildDraftDocx(naskah, cover))).toEqual(naskah);
  });

  it("memakai A4, margin 4-4-3-3 cm, nomor romawi sebelum BAB I, dan daftar isi bernomor halaman", async () => {
    const xml = await documentXml(await buildDraftDocx(naskah, cover));
    expect(xml).toContain('w:w="11906" w:h="16838"');
    expect(xml).toMatch(/w:top="2268" w:right="1701" w:bottom="1701" w:left="2268"/);
    expect(xml).toContain('w:fmt="lowerRoman"');
    expect(xml).toContain('w:start="1" w:fmt="decimal"');
    expect(xml).toContain("TOC \\h \\o &quot;1-3&quot;");
    // Entri daftar isi sudah berisi nomor halaman: BAB I di halaman 1.
    expect(xml).toMatch(/BAB I PENDAHULUAN[\s\S]*?<w:t[^>]*>1<\/w:t>/);
    expect(xml).toContain("PENGARUH MEDIA BELAJAR");
  });

  it("menambah daftar tabel bernomor halaman dan menulis judul tabel dengan nomornya", async () => {
    const xml = await documentXml(await buildDraftDocx(naskah, cover));
    expect(xml).toContain("DAFTAR TABEL");
    expect(xml).not.toContain("DAFTAR GAMBAR");
    expect(xml).toMatch(/Tabel 1\.1 [\s\S]*?Data[\s\S]*?pretest[\s\S]*?<w:t[^>]*>1<\/w:t>/);
    expect(xml).toContain("(1.1)");
  });

  it("menulis nomor bab dengan angka romawi", () => {
    expect([1, 4, 9, 14].map(toRoman)).toEqual(["I", "IV", "IX", "XIV"]);
  });
});
