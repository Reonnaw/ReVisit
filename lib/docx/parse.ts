import JSZip from "jszip";
import mammoth from "mammoth";
import { PLACEHOLDER } from "./placeholder";

export { PLACEHOLDER };

export type ParsedParagraph = { bab: number; teks: string };


export class DocxError extends Error {}

export function detectFileKind(bytes: Uint8Array): "zip" | "pdf" | "doc" | "unknown" {
  const startsWith = (sig: number[]) => sig.every((byte, i) => bytes[i] === byte);
  if (startsWith([0x50, 0x4b, 0x03, 0x04])) return "zip";
  if (startsWith([0x25, 0x50, 0x44, 0x46])) return "pdf";
  if (startsWith([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return "doc";
  return "unknown";
}

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };

export function romanToNumber(roman: string): number {
  let total = 0;
  for (let i = 0; i < roman.length; i++) {
    const value = ROMAN[roman[i]];
    const next = ROMAN[roman[i + 1]] ?? 0;
    total += value < next ? -value : value;
  }
  return total;
}

/** "BAB IV PEMBAHASAN" -> 4, "Bab 2" -> 2, "DAFTAR PUSTAKA" -> null */
export function chapterNumber(heading: string): number | null {
  const match = heading.trim().match(/^bab\s+([ivxlc]+|\d+)\b/i);
  if (!match) return null;
  return /\d/.test(match[1]) ? Number(match[1]) : romanToNumber(match[1].toUpperCase());
}

// Bentuk minimum pohon dokumen mammoth yang kita baca.
type DocNode = {
  type: string;
  value?: string;
  styleId?: string | null;
  styleName?: string | null;
  children?: DocNode[];
};

function textOf(node: DocNode): string {
  switch (node.type) {
    case "text":
      return node.value ?? "";
    case "tab":
    case "break":
      return " ";
    case "image":
      return ` ${PLACEHOLDER.gambar} `;
    default:
      return (node.children ?? []).map(textOf).join("");
  }
}

function isHeading1(node: DocNode) {
  return (
    /^(heading|judul) ?1$/i.test(node.styleName ?? "") ||
    /^(heading|judul)1$/i.test(node.styleId ?? "")
  );
}

// mammoth membuang rumus Word tanpa jejak, jadi rumus diganti teks penanda sebelum dibaca.
async function replaceEquations(bytes: Uint8Array): Promise<Uint8Array> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(bytes);
  } catch {
    throw new DocxError("File rusak atau bukan dokumen Word .docx.");
  }
  const documentXml = await zip.file("word/document.xml")?.async("string");
  if (documentXml === undefined) {
    throw new DocxError("File rusak atau bukan dokumen Word .docx.");
  }
  if (!documentXml.includes("<m:oMath")) return bytes;

  const replaced = documentXml.replace(
    /<m:oMathPara\b[\s\S]*?<\/m:oMathPara>|<m:oMath\b[\s\S]*?<\/m:oMath>/g,
    `<w:r><w:t>${PLACEHOLDER.rumus}</w:t></w:r>`,
  );
  zip.file("word/document.xml", replaced);
  return zip.generateAsync({ type: "uint8array" });
}

/**
 * Membaca paragraf per bab. Judul bab (Heading 1) tidak ikut disimpan; nomor bab
 * diambil dari teksnya ("BAB II ..."). Heading 1 lain seperti DAFTAR PUSTAKA
 * dihitung di luar bab (0). Jika tidak ada judul berpola "BAB n", setiap
 * Heading 1 dianggap bab berikutnya.
 */
export async function parseDocx(bytes: Uint8Array): Promise<ParsedParagraph[]> {
  const prepared = await replaceEquations(bytes);

  let root: DocNode = { type: "document" };
  await mammoth.convertToHtml(
    { buffer: Buffer.from(prepared) },
    {
      transformDocument: (document: DocNode) => {
        root = document;
        return document;
      },
    },
  );

  const blocks = root.children ?? [];
  const headings = blocks.filter((node) => node.type === "paragraph" && isHeading1(node));
  const numbered = headings.some((node) => chapterNumber(textOf(node)) !== null);

  const paragraphs: ParsedParagraph[] = [];
  let bab = 0;
  for (const node of blocks) {
    if (node.type === "table") {
      paragraphs.push({ bab, teks: PLACEHOLDER.tabel });
      continue;
    }
    if (node.type !== "paragraph") continue;

    const teks = textOf(node).replace(/\s+/g, " ").trim();
    if (isHeading1(node)) {
      bab = numbered ? (chapterNumber(teks) ?? 0) : bab + 1;
    } else if (teks) {
      paragraphs.push({ bab, teks });
    }
  }

  if (paragraphs.length === 0) {
    throw new DocxError("Dokumen tidak berisi paragraf teks.");
  }
  return paragraphs;
}
