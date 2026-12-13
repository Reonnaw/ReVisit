import { Document, HeadingLevel, Packer, Paragraph } from "docx";
import { babHeading } from "../labels";
import type { ParsedParagraph } from "./parse";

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
      children.push(new Paragraph({ text: babHeading(paragraph.bab), heading: HeadingLevel.HEADING_1 }));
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
