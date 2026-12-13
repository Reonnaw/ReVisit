import { Document, HeadingLevel, Packer, Paragraph } from "docx";
import type { ParsedParagraph } from "./parse";

/** Judul bab tidak disimpan saat impor, jadi bagian di luar bab diberi judul umum ini. */
export const OUTSIDE_CHAPTER_HEADING = "DI LUAR BAB";

const ROMAN: [number, string][] = [
  [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function toRoman(value: number): string {
  let rest = value;
  let result = "";
  for (const [amount, symbol] of ROMAN) {
    while (rest >= amount) {
      result += symbol;
      rest -= amount;
    }
  }
  return result;
}

/**
 * Menyusun file Word dari paragraf versi editor. Hasilnya bisa diimpor ulang
 * dengan pembagian bab yang sama. Format mengikuti kebiasaan skripsi: Times New
 * Roman 12, spasi 1,5.
 */
export async function buildDraftDocx(paragraphs: ParsedParagraph[]): Promise<Uint8Array> {
  const children: Paragraph[] = [];
  let bab = 0;
  for (const paragraph of paragraphs) {
    if (paragraph.bab !== bab) {
      const heading = paragraph.bab === 0 ? OUTSIDE_CHAPTER_HEADING : `BAB ${toRoman(paragraph.bab)}`;
      children.push(new Paragraph({ text: heading, heading: HeadingLevel.HEADING_1 }));
      bab = paragraph.bab;
    }
    children.push(new Paragraph(paragraph.teks));
  }

  const document = new Document({
    styles: {
      default: {
        document: {
          run: { font: "Times New Roman", size: 24 },
          paragraph: { spacing: { line: 360 } },
        },
      },
    },
    sections: [{ children }],
  });
  return new Uint8Array(await Packer.toBuffer(document));
}
