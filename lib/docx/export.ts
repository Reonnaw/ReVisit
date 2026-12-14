import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  type ISectionOptions,
  NumberFormat,
  Packer,
  PageNumber,
  Paragraph,
  StyleLevel,
  Tab,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TabStopType,
  TextRun,
  WidthType,
} from "docx";
import { estimatePageNumbersWith } from "docx/layout";
import { babHeading } from "../labels";
import {
  type Gambar,
  type Kind,
  parseObjek,
  type Persamaan,
  type Sheet,
  type SheetItem,
  subheadingLevel,
  type Tabel,
  toSheets,
} from "../skripsi/format";
import { parseInline, plainInline, sliceInline } from "../skripsi/inline";
import type { ParsedParagraph } from "./parse";

export type CoverInfo = { judul: string; nama: string; nim: string };

// Satuan Word: twip (1/1440 inci), 1 cm = 567 twip; ukuran huruf dalam setengah poin.
const CM = 567;
const FONT = "Times New Roman";
const SIZE = 24;
const LINE_15 = 360;
/** Margin umum pedoman skripsi: kiri dan atas 4 cm, kanan dan bawah 3 cm. */
const PAGE = {
  margin: { top: 4 * CM, left: 4 * CM, bottom: 3 * CM, right: 3 * CM, header: 2 * CM, footer: Math.round(1.5 * CM) },
};
const HEADING = { 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3, 4: HeadingLevel.HEADING_4 } as const;

const pageNumber = (alignment: (typeof AlignmentType)[keyof typeof AlignmentType]) =>
  new Paragraph({ alignment, indent: { firstLine: 0 }, children: [new TextRun({ children: [PageNumber.CURRENT] })] });
const empty = () => new Paragraph({ children: [] });

/** Halaman sebelum BAB I bernomor romawi kecil di tengah bawah. Halaman judul dihitung i, tanpa nomor tercetak. */
const frontMatter = (start?: number): Omit<ISectionOptions, "children"> => ({
  properties: { page: { ...PAGE, pageNumbers: { formatType: NumberFormat.LOWER_ROMAN, start } } },
  headers: { default: new Header({ children: [empty()] }) },
  footers: { default: new Footer({ children: start ? [empty()] : [pageNumber(AlignmentType.CENTER)] }) },
});
/**
 * Aturan umum pedoman skripsi: halaman pertama setiap bab bernomor di tengah bawah,
 * halaman berikutnya di kanan atas. BAB I mulai dari halaman 1.
 */
const bodyMatter = (start?: number): Omit<ISectionOptions, "children"> => ({
  properties: { titlePage: true, page: { ...PAGE, pageNumbers: { formatType: NumberFormat.DECIMAL, start } } },
  headers: { first: new Header({ children: [empty()] }), default: new Header({ children: [pageNumber(AlignmentType.RIGHT)] }) },
  footers: { first: new Footer({ children: [pageNumber(AlignmentType.CENTER)] }), default: new Footer({ children: [empty()] }) },
});

function coverPage({ judul, nama, nim }: CoverInfo): Paragraph[] {
  const line = (text: string, options: { bold?: boolean; before?: number; size?: number } = {}) =>
    new Paragraph({
      style: "Sampul",
      spacing: { before: options.before ?? 0 },
      children: [new TextRun({ text, bold: options.bold, size: options.size })],
    });
  return [
    line(judul.toLocaleUpperCase("id"), { bold: true, size: 28 }),
    line("SKRIPSI", { bold: true, before: 720 }),
    line("Diajukan untuk memenuhi sebagian syarat memperoleh gelar Sarjana", { before: 360 }),
    // Ruang kosong untuk logo kampus.
    line("Disusun oleh:", { before: 3600 }),
    line(nama, { bold: true }),
    line(`NIM ${nim}`),
    line("PROGRAM STUDI …", { bold: true, before: 2160 }),
    line("FAKULTAS …", { bold: true }),
    line("UNIVERSITAS …", { bold: true }),
    line(String(new Date().getFullYear()), { bold: true }),
  ];
}

/** Teks berformat (lib/skripsi/inline.ts) sebagai run Word. */
function runs(teks: string, options: { size?: number } = {}): TextRun[] {
  return parseInline(teks).map(
    ({ text, marks }) =>
      new TextRun({
        text,
        bold: marks.includes("b") || undefined,
        italics: marks.includes("i") || undefined,
        superScript: marks.includes("sup") || undefined,
        subScript: marks.includes("sub") || undefined,
        size: options.size,
      }),
  );
}

// Lebar bidang tulis A4 dengan margin kiri 4 cm dan kanan 3 cm.
const TEXT_WIDTH = 14 * CM;
const PX_PER_CM = 96 / 2.54;
const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } as const;
const RULE = { style: BorderStyle.SINGLE, size: 8, color: "000000" } as const;

/** Tabel tiga garis: garis atas, garis di bawah judul kolom, dan garis bawah. */
function tabel({ judul, baris }: Tabel, label: string): (Paragraph | Table)[] {
  const columns = baris[0]?.length ?? 1;
  return [
    new Paragraph({ style: "JudulTabel", children: [new TextRun(`${label} `), ...runs(judul)] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
      borders: { top: RULE, bottom: RULE, left: NO_BORDER, right: NO_BORDER, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER },
      rows: baris.map(
        (row, r) =>
          new TableRow({
            tableHeader: r === 0,
            cantSplit: true,
            children: Array.from({ length: columns }, (_, c) =>
              new TableCell({
                borders: r === 0 ? { bottom: RULE } : undefined,
                children: [
                  new Paragraph({
                    style: "IsiTabel",
                    alignment: r === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                    children: [new TextRun(row[c] ?? "")],
                  }),
                ],
              }),
            ),
          }),
      ),
    }),
  ];
}

type ImageLoader = (src: string) => Promise<Uint8Array | null>;

async function gambar({ judul, src, lebar, tinggi }: Gambar, label: string, loadImage: ImageLoader): Promise<Paragraph[]> {
  const data = src ? await loadImage(src) : null;
  // Gambar diperkecil agar muat di bidang tulis (lebar 14 cm, tinggi paling banyak 18 cm).
  const scale = lebar && tinggi ? Math.min(1, (14 * PX_PER_CM) / lebar, (18 * PX_PER_CM) / tinggi) : 1;
  const picture =
    data && lebar && tinggi
      ? new Paragraph({
          style: "Gambar",
          children: [
            new ImageRun({
              type: src.endsWith(".png") ? "png" : "jpg",
              data,
              transformation: { width: Math.round(lebar * scale), height: Math.round(tinggi * scale) },
              altText: { name: label, title: label, description: plainInline(judul) || label },
            }),
          ],
        })
      : new Paragraph({ style: "Gambar", children: [new TextRun({ text: "[Gambar]", italics: true, color: "777777" })] });
  return [picture, new Paragraph({ style: "JudulGambar", children: [new TextRun(`${label} `), ...runs(judul)] })];
}

/** Rumus di tengah dan nomornya rata kanan, dengan tab seperti contoh pedoman. */
function persamaan({ rumus }: Persamaan, label: string): Paragraph {
  return new Paragraph({
    style: "Persamaan",
    tabStops: [
      { type: TabStopType.CENTER, position: TEXT_WIDTH / 2 },
      { type: TabStopType.RIGHT, position: TEXT_WIDTH },
    ],
    children: [new TextRun({ children: [new Tab()] }), ...runs(rumus), new TextRun({ children: [new Tab(), label] })],
  });
}

async function bodyParagraphs(
  { block: { teks }, kind, label }: SheetItem<ParsedParagraph>,
  loadImage: ImageLoader,
): Promise<(Paragraph | Table)[]> {
  const objek = parseObjek(teks);
  if (objek?.jenis === "tabel") return tabel(objek, label!);
  if (objek?.jenis === "gambar") return gambar(objek, label!, loadImage);
  if (objek?.jenis === "persamaan") return [persamaan(objek, label!)];
  switch (kind) {
    case "subjudul":
      return [new Paragraph({ heading: HEADING[subheadingLevel(plainInline(teks))], children: runs(teks) })];
    case "daftar": {
      // Tab setelah nomor membuat baris lanjutan sejajar dengan teks, seperti daftar di Word.
      const marker = plainInline(teks).split(" ")[0];
      return [
        new Paragraph({
          style: "Daftar",
          children: [new TextRun({ children: [marker, new Tab()] }), ...runs(sliceInline(teks, marker.length).trimStart())],
        }),
      ];
    }
    case "pustaka":
      return [new Paragraph({ style: "Pustaka", children: runs(teks) })];
    case "sumber":
      return [new Paragraph({ style: "Sumber", children: runs(teks) })];
    case "sisipan":
      return [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          indent: { firstLine: 0 },
          children: [new TextRun({ text: teks, italics: true, color: "777777" })],
        }),
      ];
    default:
      return [new Paragraph({ children: runs(teks) })];
  }
}

async function sheetChildren(sheet: Sheet<ParsedParagraph>, loadImage: ImageLoader): Promise<(Paragraph | Table)[]> {
  const heading =
    sheet.bab > 0
      ? new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun(babHeading(sheet.bab)), ...(sheet.title ? [new TextRun({ text: "", break: 1 }), ...runs(sheet.title.teks)] : [])],
        })
      : sheet.title && new Paragraph({ heading: HeadingLevel.HEADING_1, children: runs(sheet.title.teks) });
  const body = await Promise.all(sheet.items.map((item) => bodyParagraphs(item, loadImage)));
  return [...(heading ? [heading] : []), ...body.flat()];
}

const plain = { color: "000000", font: FONT, size: SIZE, bold: true, italics: false };
const noIndent = { firstLine: 0, left: 0 };

/**
 * Menyusun file Word berformat skripsi: A4, margin 4-4-3-3 cm, Times New Roman 12,
 * spasi 1,5, halaman judul, daftar isi bernomor halaman, dan nomor halaman romawi
 * sebelum BAB I. Halaman judul dan daftar isi dilewati saat file diimpor ulang,
 * jadi pembagian bab tetap sama. Dipakai di server dan di browser.
 */
export async function buildDraftDocx(
  paragraphs: ParsedParagraph[],
  cover: CoverInfo,
  loadImage: ImageLoader = async () => null,
): Promise<Uint8Array> {
  const sheets = toSheets(paragraphs);
  const firstChapter = sheets.findIndex((sheet) => sheet.bab > 0);
  const front = firstChapter < 0 ? sheets : sheets.slice(0, firstChapter);
  const rest = firstChapter < 0 ? [] : sheets.slice(firstChapter);
  const has = (kind: Kind) => sheets.some((sheet) => sheet.items.some((item) => item.kind === kind));
  // Daftar tabel dan daftar gambar disusun Word dari paragraf berjudul tabel/gambar, setelah daftar isi.
  const lists = [
    ...(has("tabel") ? [{ judul: "DAFTAR TABEL", style: "JudulTabel" }] : []),
    ...(has("gambar") ? [{ judul: "DAFTAR GAMBAR", style: "JudulGambar" }] : []),
  ];

  const sections: ISectionOptions[] = [
    { ...frontMatter(1), children: coverPage(cover) },
    ...(await Promise.all(front.map(async (sheet) => ({ ...frontMatter(), children: await sheetChildren(sheet, loadImage) })))),
    {
      ...frontMatter(),
      children: [
        new Paragraph({ text: "DAFTAR ISI", style: "TOCHeading" }),
        new TableOfContents("Daftar Isi", { hyperlink: true, headingStyleRange: "1-3" }),
      ],
    },
    ...lists.map(({ judul, style }) => ({
      ...frontMatter(),
      children: [
        new Paragraph({ text: judul, style: "TOCHeading" }),
        new TableOfContents(judul, { hyperlink: true, stylesWithLevels: [new StyleLevel(style, 1)] }),
      ],
    })),
    ...(await Promise.all(
      rest.map(async (sheet, i) => ({ ...bodyMatter(i === 0 ? 1 : undefined), children: await sheetChildren(sheet, loadImage) })),
    )),
  ];

  const document = new Document({
    creator: cover.nama,
    title: cover.judul,
    // Nomor halaman daftar isi langsung terisi, juga di LibreOffice dan Google Docs.
    pageNumbers: estimatePageNumbersWith({ guess: true }),
    styles: {
      default: {
        document: {
          run: { font: FONT, size: SIZE },
          paragraph: { alignment: AlignmentType.JUSTIFIED, indent: { firstLine: Math.round(1.27 * CM) }, spacing: { line: LINE_15, before: 0, after: 0 } },
        },
        heading1: { run: plain, paragraph: { alignment: AlignmentType.CENTER, indent: noIndent, spacing: { before: 0, after: 3 * LINE_15 }, keepNext: true } },
        heading2: { run: plain, paragraph: { alignment: AlignmentType.LEFT, indent: noIndent, spacing: { before: 240, after: 0 }, keepNext: true } },
        heading3: { run: plain, paragraph: { alignment: AlignmentType.LEFT, indent: noIndent, spacing: { before: 240, after: 0 }, keepNext: true } },
        heading4: { run: plain, paragraph: { alignment: AlignmentType.LEFT, indent: noIndent, spacing: { before: 240, after: 0 }, keepNext: true } },
      },
      paragraphStyles: [
        { id: "Sampul", name: "Sampul", basedOn: "Normal", paragraph: { alignment: AlignmentType.CENTER, indent: noIndent } },
        {
          id: "TOCHeading",
          name: "TOC Heading",
          basedOn: "Normal",
          run: { bold: true },
          paragraph: { alignment: AlignmentType.CENTER, indent: noIndent, spacing: { after: 3 * LINE_15 } },
        },
        { id: "Daftar", name: "Daftar", basedOn: "Normal", paragraph: { indent: { left: Math.round(1.27 * CM), hanging: Math.round(0.63 * CM) } } },
        {
          id: "Pustaka",
          name: "Pustaka",
          basedOn: "Normal",
          // Satu entri berspasi tunggal, antarentri berjarak satu baris, baris lanjutan menjorok.
          paragraph: { alignment: AlignmentType.LEFT, indent: { left: Math.round(1.27 * CM), hanging: Math.round(1.27 * CM) }, spacing: { line: 240, after: 240 } },
        },
        // Judul tabel di atas tabel dan judul gambar di bawah gambar: spasi tunggal, inden gantung, tanpa titik.
        ...["JudulTabel", "JudulGambar"].map((id) => ({
          id,
          name: id === "JudulTabel" ? "Judul Tabel" : "Judul Gambar",
          basedOn: "Normal",
          next: "Normal",
          paragraph: {
            alignment: AlignmentType.CENTER,
            indent: noIndent,
            spacing: { line: 240, before: id === "JudulTabel" ? 240 : 120, after: id === "JudulTabel" ? 120 : 240 },
            keepNext: id === "JudulTabel",
          },
        })),
        { id: "Gambar", name: "Gambar", basedOn: "Normal", paragraph: { alignment: AlignmentType.CENTER, indent: noIndent, spacing: { line: 240, before: 240 }, keepNext: true } },
        { id: "IsiTabel", name: "Isi Tabel", basedOn: "Normal", run: { size: 22 }, paragraph: { indent: noIndent, spacing: { line: 240, before: 40, after: 40 } } },
        { id: "Sumber", name: "Sumber", basedOn: "Normal", run: { size: 22 }, paragraph: { alignment: AlignmentType.LEFT, indent: noIndent, spacing: { line: 240, before: 60, after: 240 } } },
        { id: "Persamaan", name: "Persamaan", basedOn: "Normal", paragraph: { alignment: AlignmentType.LEFT, indent: noIndent, spacing: { before: 120, after: 120 } } },
        ...[1, 2, 3].map((level) => ({
          id: `TOC${level}`,
          name: `toc ${level}`,
          basedOn: "Normal",
          paragraph: { alignment: AlignmentType.LEFT, indent: { firstLine: 0, left: (level - 1) * Math.round(0.63 * CM) } },
        })),
      ],
    },
    sections,
  });
  return new Uint8Array(await Packer.toArrayBuffer(document));
}
