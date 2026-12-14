import { PLACEHOLDER } from "../docx/placeholder";
import { parseInline, plainInline, sliceInline, toMarkup, upperInline } from "./inline";

/**
 * Gaya paragraf naskah diturunkan dari teksnya, tidak disimpan: "1.1 Latar Belakang"
 * menjadi subjudul, "PENDAHULUAN" di awal bab menjadi judul bab, isi setelah
 * "DAFTAR PUSTAKA" menjadi entri pustaka. Editor, penampil, dan ekspor Word memakai
 * aturan yang sama, jadi tampilan di layar sama dengan file yang diunduh.
 */
export type Kind =
  | "judulBab"
  | "judulBagian"
  | "subjudul"
  | "daftar"
  | "pustaka"
  | "sisipan"
  | "paragraf"
  | "tabel"
  | "gambar"
  | "persamaan"
  | "sumber";

/**
 * Tabel, gambar, dan persamaan disimpan sebagai JSON di teks paragraf, karena paragraf
 * adalah satuan versi dan komentar. Judul tabel/gambar dan rumus boleh berformat
 * (lib/skripsi/inline.ts); isi sel tabel teks polos. Nomornya ("Tabel 2.1") tidak
 * disimpan, dihitung dari urutan di bab.
 */
export type Tabel = { jenis: "tabel"; judul: string; baris: string[][] };
export type Gambar = { jenis: "gambar"; judul: string; src: string; lebar: number; tinggi: number };
export type Persamaan = { jenis: "persamaan"; rumus: string };
export type Objek = Tabel | Gambar | Persamaan;

/** Nama file gambar di penyimpanan: hash isi file, jadi versi yang sama berbagi file. */
export const GAMBAR_FILE = /^[0-9a-f]{40}\.(png|jpg)$/;

/** `judul` diisi editor; tanpa itu judul dikenali dari teksnya. */
type Text = { bab: number; teks: string; judul?: boolean };

const placeholders = new Set<string>(Object.values(PLACEHOLDER));
const PUSTAKA = /PUSTAKA|REFERENSI|REFERENCES|BIBLIOGRAFI/;
// Entri pustaka berhuruf kapital (nama lembaga) bukan judul bagian baru.
const AFTER_PUSTAKA = /^(LAMPIRAN|DAFTAR|RIWAYAT|BIODATA|GLOSARIUM|INDEKS)\b/;
const LIST_ITEM = /^(\d{1,2}[.)]|[a-z][.)]|[-–•])\s+\S/;
const MARKER = /^(\d+(\.\d+)*\.?|[A-Za-z][.)]|\d{1,2}\)|[-–•])\s+/;

export function isPlaceholder(teks: string) {
  return placeholders.has(teks);
}

const str = (value: unknown) => (typeof value === "string" ? value : "");
const size = (value: unknown) => (typeof value === "number" && value > 0 ? Math.round(value) : 0);

/** Null untuk paragraf biasa. Isi dari luar dirapikan supaya aman ditampilkan dan diekspor. */
export function parseObjek(teks: string): Objek | null {
  if (!teks.startsWith('{"jenis":')) return null;
  let value: Record<string, unknown>;
  try {
    value = JSON.parse(teks);
  } catch {
    return null;
  }
  switch (value.jenis) {
    case "tabel": {
      const rows = Array.isArray(value.baris) ? value.baris.filter(Array.isArray) : [];
      const width = Math.max(1, ...rows.map((row) => row.length));
      const baris = rows.map((row) => Array.from({ length: width }, (_, i) => str(row[i])));
      return { jenis: "tabel", judul: str(value.judul), baris: baris.length > 0 ? baris : [[""]] };
    }
    case "gambar": {
      const src = str(value.src);
      return {
        jenis: "gambar",
        judul: str(value.judul),
        src: GAMBAR_FILE.test(src) ? src : "",
        lebar: size(value.lebar),
        tinggi: size(value.tinggi),
      };
    }
    case "persamaan":
      return { jenis: "persamaan", rumus: str(value.rumus) };
    default:
      return null;
  }
}

export function objekTeks(objek: Objek): string {
  const { jenis, ...rest } = objek;
  return JSON.stringify({ jenis, ...rest });
}

/**
 * Teks polos untuk pencocokan versi, kutipan komentar, diff, dan kartu latihan.
 * Kutipan dari judul atau sel tabel di penampil tetap ditemukan di sini.
 */
export function plainText(teks: string): string {
  const objek = parseObjek(teks);
  if (!objek) return plainInline(teks);
  switch (objek.jenis) {
    case "tabel":
      return ["Tabel:", plainInline(objek.judul), ...objek.baris.flat()].filter(Boolean).join(" ");
    case "gambar":
      return `Gambar: ${plainInline(objek.judul)}`;
    case "persamaan":
      return `Persamaan: ${plainInline(objek.rumus)}`;
  }
}

/**
 * Subjudul bernomor seperti "1.1 Latar Belakang" atau "A. Rumusan Masalah".
 * Kalimat berakhiran tanda baca dan daftar "1." tidak dihitung, karena itu isi paragraf.
 */
export function isSubheading(teks: string) {
  const trimmed = teks.trim();
  return (
    /^(\d+(\.\d+)+\.?|[A-Z]\.)\s+\S/.test(trimmed) &&
    !/[.,:;?!]$/.test(trimmed) &&
    trimmed.split(/\s+/).length <= 12
  );
}

/** "1.1" -> 2, "1.1.1" -> 3, "A." -> 2. Sama dengan tingkat Heading di Word. */
export function subheadingLevel(teks: string): 2 | 3 | 4 {
  const number = teks.trim().match(/^\d+(\.\d+)+/)?.[0];
  return number ? (Math.min(number.split(".").length, 4) as 2 | 3 | 4) : 2;
}

/** "1. Bagaimana ...", "a) ...", "- ...": butir daftar dengan inden gantung. */
export function isListItem(teks: string) {
  return LIST_ITEM.test(teks.trim());
}

/** "PENDAHULUAN", "DAFTAR PUSTAKA": kapital semua, pendek, tanpa tanda baca di akhir. */
export function isUpperTitle(teks: string) {
  const trimmed = teks.trim();
  return (
    /^\p{L}/u.test(trimmed) &&
    trimmed === trimmed.toLocaleUpperCase("id") &&
    !/[.,;:]$/.test(trimmed) &&
    trimmed.split(/\s+/).length <= 12 &&
    !isSubheading(trimmed)
  );
}

export function blockKinds(blocks: readonly Text[]): Kind[] {
  let pustaka = false;
  let previous: Kind | null = null;
  return blocks.map((block, i) => {
    const first = i === 0 || blocks[i - 1].bab !== block.bab;
    if (first) {
      pustaka = false;
      previous = null;
    }
    const kind = kindOf(block, first);
    previous = kind;
    return kind;
  });

  function kindOf(block: Text, first: boolean): Kind {
    if (isPlaceholder(block.teks)) return "sisipan";
    const objek = parseObjek(block.teks);
    if (objek) return objek.jenis;
    const text = plainInline(block.teks);
    // "Sumber: ..." tepat di bawah tabel atau gambar.
    if ((previous === "tabel" || previous === "gambar") && /^sumber\s*:/i.test(text)) return "sumber";
    const title = block.judul ?? (isUpperTitle(text) && (block.bab === 0 ? !pustaka || AFTER_PUSTAKA.test(text) : first));
    if (title) {
      if (block.bab > 0) return "judulBab";
      pustaka = PUSTAKA.test(text);
      return "judulBagian";
    }
    if (pustaka) return "pustaka";
    if (isSubheading(text)) return "subjudul";
    if (isListItem(text)) return "daftar";
    return "paragraf";
  }
}

/** "Tabel 2.1", "Gambar 3.2", "(3.1)": bernomor per bab menurut urutan muncul; di luar bab cukup "Tabel 1". */
export function objekLabels(blocks: readonly { bab: number }[], kinds: readonly Kind[]): (string | null)[] {
  const counts = new Map<string, number>();
  return kinds.map((kind, i) => {
    if (kind !== "tabel" && kind !== "gambar" && kind !== "persamaan") return null;
    const { bab } = blocks[i];
    const n = (counts.get(`${kind}:${bab}`) ?? 0) + 1;
    counts.set(`${kind}:${bab}`, n);
    const nomor = bab > 0 ? `${bab}.${n}` : String(n);
    return kind === "tabel" ? `Tabel ${nomor}` : kind === "gambar" ? `Gambar ${nomor}` : `(${nomor})`;
  });
}

export type SheetItem<T> = { block: T; kind: Kind; label: string | null };
export type Sheet<T> = { bab: number; title: T | null; items: SheetItem<T>[] };

/** Halaman naskah: setiap bab dan setiap bagian di luar bab (ABSTRAK, DAFTAR PUSTAKA) mulai di halaman baru. */
export function toSheets<T extends Text>(blocks: readonly T[]): Sheet<T>[] {
  const kinds = blockKinds(blocks);
  const labels = objekLabels(blocks, kinds);
  const sheets: Sheet<T>[] = [];
  blocks.forEach((block, i) => {
    const item = { block, kind: kinds[i], label: labels[i] };
    const last = sheets.at(-1);
    if (item.kind === "judulBab" || item.kind === "judulBagian") sheets.push({ bab: block.bab, title: block, items: [] });
    else if (!last || last.bab !== block.bab) sheets.push({ bab: block.bab, title: null, items: [item] });
    else last.items.push(item);
  });
  return sheets;
}

export type Style = "paragraf" | "subjudul" | "subsubjudul" | "daftar" | "judulBagian";

function sentenceCase(teks: string) {
  const runs = parseInline(teks).map((run, i) => ({
    ...run,
    text: i === 0 ? run.text.charAt(0) + run.text.slice(1).toLocaleLowerCase("id") : run.text.toLocaleLowerCase("id"),
  }));
  return toMarkup(runs);
}

function markerOf(teks: string) {
  return teks.trim().split(/\s+/)[0];
}

/** "1.3" -> "1.4", "2.3.1." -> "2.3.2.", "B." -> "C.", "a)" -> "b)", "-" -> "-" */
function nextMarker(marker: string) {
  if (/\d/.test(marker)) return marker.replace(/\d+(?=\D*$)/, (n) => String(Number(n) + 1));
  if (/^[A-Za-z]/.test(marker)) return String.fromCharCode(marker.charCodeAt(0) + 1) + marker.slice(1);
  return marker;
}

/**
 * Teks paragraf `index` setelah gayanya diganti dari menu gaya editor. Nomor
 * subjudul dan daftar melanjutkan nomor sebelumnya di bab yang sama.
 */
export function restyle(blocks: readonly Text[], index: number, style: Style): string {
  const { bab, teks } = blocks[index];
  const plain = plainInline(teks);
  const trimmed = plain.trim();
  const marker = isSubheading(trimmed) || isListItem(trimmed) ? (trimmed.match(MARKER)?.[0].length ?? 0) : 0;
  const isi = sliceInline(teks, plain.length - plain.trimStart().length + marker).trim();
  const before = blocks
    .slice(0, index)
    .filter((block) => block.bab === bab)
    .map((block) => plainInline(block.teks).trim());
  const lastHeading = (levels: number[]) =>
    before.findLast((t) => isSubheading(t) && levels.includes(subheadingLevel(t)));

  switch (style) {
    case "paragraf":
      return isUpperTitle(trimmed) ? sentenceCase(isi) : isi;
    case "judulBagian":
      return upperInline(isi);
    case "subjudul": {
      const last = lastHeading([2]);
      return `${last ? nextMarker(markerOf(last)) : `${bab}.1`} ${isi}`;
    }
    case "subsubjudul": {
      const last = lastHeading([2, 3]);
      const marker = !last
        ? `${bab}.1.1`
        : subheadingLevel(last) === 3
          ? nextMarker(markerOf(last))
          : /^\d/.test(last)
            ? `${markerOf(last).replace(/\.$/, "")}.1`
            : `${bab}.1.1`;
      return `${marker} ${isi}`;
    }
    case "daftar": {
      const previous = before.at(-1);
      return `${previous && isListItem(previous) ? nextMarker(markerOf(previous)) : "1."} ${isi}`;
    }
  }
}
