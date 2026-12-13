import { Document, HeadingLevel, ImageRun, Math as WordMath, MathRun, Packer, Paragraph, Table, TableCell, TableRow, TextRun } from "docx";
import { describe, expect, it } from "vitest";
import { toRoman } from "../labels";
import { buildDraftDocx } from "./export";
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
  it("membagi paragraf per bab dan mengganti tabel, gambar, serta rumus dengan penanda", async () => {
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
      { bab: 1, teks: "Latar belakang penelitian." },
      { bab: 1, teks: PLACEHOLDER.tabel },
      { bab: 2, teks: `Rumus luas: ${PLACEHOLDER.rumus}` },
      { bab: 2, teks: PLACEHOLDER.gambar },
      { bab: 0, teks: "Sumber pertama." },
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
      { bab: 1, teks: "Satu." },
      { bab: 2, teks: "Dua." },
    ]);
  });

  it("menolak file yang bukan docx dan dokumen tanpa teks", async () => {
    await expect(parseDocx(new TextEncoder().encode("bukan zip"))).rejects.toBeInstanceOf(DocxError);
    await expect(parseDocx(await buildDocx([heading("BAB I")]))).rejects.toBeInstanceOf(DocxError);
  });
});

describe("buildDraftDocx", () => {
  it("menghasilkan file yang terbaca ulang dengan bab yang sama", async () => {
    const paragraphs = [
      { bab: 0, teks: "Kata pengantar." },
      { bab: 1, teks: "Latar belakang." },
      { bab: 4, teks: PLACEHOLDER.tabel },
      { bab: 0, teks: "Sumber pertama." },
    ];
    expect(await parseDocx(await buildDraftDocx(paragraphs))).toEqual(paragraphs);
  });

  it("menulis nomor bab dengan angka romawi", () => {
    expect([1, 4, 9, 14].map(toRoman)).toEqual(["I", "IV", "IX", "XIV"]);
  });
});
