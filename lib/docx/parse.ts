import JSZip from "jszip";
import mammoth from "mammoth";
import { isPlaceholder, objekTeks, parseObjek } from "../skripsi/format";
import { type Mark, type Run, plainInline, sliceInline, toMarkup } from "../skripsi/inline";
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
  isBold?: boolean;
  isItalic?: boolean;
  verticalAlignment?: string;
  contentType?: string;
  read?: () => Promise<Uint8Array>;
  children?: DocNode[];
};

/** Menyimpan gambar dan mengembalikan nama filenya, atau null jika formatnya tidak didukung. */
export type ImageSaver = (bytes: Uint8Array) => Promise<{ src: string; lebar: number; tinggi: number } | null>;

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

function runsOf(node: DocNode, marks: readonly Mark[] = []): Run[] {
  switch (node.type) {
    case "text":
      return [{ text: node.value ?? "", marks }];
    case "tab":
    case "break":
      return [{ text: " ", marks }];
    case "image":
      return [{ text: ` ${PLACEHOLDER.gambar} `, marks: [] }];
    case "run": {
      const next = [...marks];
      if (node.isBold) next.push("b");
      if (node.isItalic) next.push("i");
      if (node.verticalAlignment === "superscript") next.push("sup");
      if (node.verticalAlignment === "subscript") next.push("sub");
      return (node.children ?? []).flatMap((child) => runsOf(child, next));
    }
    default:
      return (node.children ?? []).flatMap((child) => runsOf(child, marks));
  }
}

/**
 * Teks paragraf berformat. Tebal di judul dan paragraf yang seluruhnya tebal dibuang,
 * karena itu gaya judul, bukan penekanan kata.
 */
function markupOf(node: DocNode, heading: boolean): string {
  let runs = runsOf(node);
  const visible = runs.filter(({ text }) => text.trim());
  if (heading || (visible.length > 0 && visible.every(({ marks }) => marks.includes("b")))) {
    runs = runs.map((run) => ({ ...run, marks: run.marks.filter((mark) => mark !== "b") }));
  }
  return toMarkup(runs).replace(/\s+/g, " ").trim();
}

function imagesOf(node: DocNode): DocNode[] {
  return node.type === "image" ? [node] : (node.children ?? []).flatMap(imagesOf);
}

function cellsOf(table: DocNode): string[][] {
  const rows = (table.children ?? []).filter((node) => node.type === "tableRow");
  return rows.map((row) =>
    (row.children ?? [])
      .filter((node) => node.type === "tableCell")
      .map((cell) => textOf(cell).replace(/\s+/g, " ").trim()),
  );
}

// "Tabel 2.1 Data penjualan", "Gambar IV.3: Arsitektur", "Tabel 3. Hasil uji".
const CAPTION = /^(tabel|gambar)\s+([ivxlc]+|\d+)([.\-]\d+)*\.?\s*[:.\-–—]?\s+/i;

/** Judul tanpa nomornya, jika teks ini keterangan tabel atau gambar. */
function captionOf(markup: string, jenis: "tabel" | "gambar"): string | null {
  const match = plainInline(markup).match(CAPTION);
  if (!match || match[1].toLowerCase() !== jenis) return null;
  return sliceInline(markup, match[0].length).trim();
}

function isHeading1(node: DocNode) {
  return (
    /^(heading|judul) ?1$/i.test(node.styleName ?? "") ||
    /^(heading|judul)1$/i.test(node.styleId ?? "")
  );
}

// Halaman judul dan daftar isi dari file ekspor ReVisit atau dari Word, bukan isi naskah.
const SKIPPED_STYLE = /^(sampul|toc ?\d|toc ?heading)$/i;
function isSkipped(node: DocNode) {
  return SKIPPED_STYLE.test(node.styleName ?? "") || SKIPPED_STYLE.test(node.styleId ?? "");
}

/** "BAB I PENDAHULUAN" -> "PENDAHULUAN", "Bab 2: Tinjauan Pustaka" -> "TINJAUAN PUSTAKA" */
function chapterTitle(heading: string) {
  return heading.replace(/^bab\s+([ivxlc]+|\d+)\b[\s.:\-–—]*/i, "").toLocaleUpperCase("id");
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
 * Membaca paragraf per bab. Nomor bab diambil dari judul Heading 1 ("BAB II ..."),
 * dan judulnya ("TINJAUAN PUSTAKA") disimpan kapital sebagai paragraf pertama bab,
 * baik satu baris dengan "BAB II" maupun Heading 1 sesudahnya. Heading 1 lain seperti
 * DAFTAR PUSTAKA menjadi judul bagian di luar bab (0). Jika tidak ada judul berpola
 * "BAB n", setiap Heading 1 dianggap bab berikutnya.
 */
export async function parseDocx(bytes: Uint8Array, options: { onImage?: ImageSaver } = {}): Promise<ParsedParagraph[]> {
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
  let awaitingTitle = false;
  for (const node of blocks) {
    if (node.type === "table") {
      // Keterangan "Tabel 2.1 ..." di atas tabel menjadi judul tabelnya.
      const last = paragraphs.at(-1);
      const judul = last && last.bab === bab ? captionOf(last.teks, "tabel") : null;
      if (judul !== null) paragraphs.pop();
      const baris = cellsOf(node);
      paragraphs.push({ bab, teks: baris.length > 0 ? objekTeks({ jenis: "tabel", judul: judul ?? "", baris }) : PLACEHOLDER.tabel });
      awaitingTitle = false;
      continue;
    }
    if (node.type !== "paragraph" || isSkipped(node)) continue;

    const plain = textOf(node).replace(/\s+/g, " ").trim();
    const images = imagesOf(node);
    if (options.onImage && images.length === 1 && plain === PLACEHOLDER.gambar) {
      const data = await images[0].read?.().catch(() => null);
      const saved = data ? await options.onImage(new Uint8Array(data)) : null;
      paragraphs.push({ bab, teks: saved ? objekTeks({ jenis: "gambar", judul: "", ...saved }) : PLACEHOLDER.gambar });
      awaitingTitle = false;
      continue;
    }
    if (!plain) continue;
    if (!isHeading1(node)) {
      const teks = markupOf(node, /heading|judul/i.test(node.styleName ?? ""));
      const last = paragraphs.at(-1);
      const lastObjek = last && last.bab === bab ? parseObjek(last.teks) : null;
      const caption = captionOf(teks, "gambar");
      // Keterangan "Gambar 2.1 ..." di bawah gambar menjadi judul gambarnya.
      if (lastObjek?.jenis === "gambar" && !lastObjek.judul && caption !== null) {
        last!.teks = objekTeks({ ...lastObjek, judul: caption });
      } else if (/^persamaan$/i.test(node.styleName ?? "")) {
        const rumus = sliceInline(teks, 0, plainInline(teks).replace(/\s*\([\divxlc.]+\)$/i, "").length).trim();
        paragraphs.push({ bab, teks: objekTeks({ jenis: "persamaan", rumus }) });
      } else {
        // Penanda tabel/gambar dari ekspor tercetak miring, tetapi disimpan polos.
        paragraphs.push({ bab, teks: isPlaceholder(plain) ? plain : teks });
      }
      awaitingTitle = false;
      continue;
    }

    const teks = plain;

    const number = numbered ? chapterNumber(teks) : null;
    if (number !== null) {
      bab = number;
      const judul = chapterTitle(teks);
      if (judul) paragraphs.push({ bab, teks: judul });
      awaitingTitle = !judul;
      continue;
    }
    if (!awaitingTitle) bab = numbered ? 0 : bab + 1;
    paragraphs.push({ bab, teks: teks.toLocaleUpperCase("id") });
    awaitingTitle = false;
  }

  if (paragraphs.length === 0) {
    throw new DocxError("Dokumen tidak berisi paragraf teks.");
  }
  return paragraphs;
}
