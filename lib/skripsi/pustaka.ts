import { escapeInline } from "./inline";

/**
 * Referensi dari file ekspor Mendeley, Zotero, atau EndNote (BibTeX .bib atau RIS .ris),
 * diformat menjadi entri daftar pustaka gaya APA 7 dengan kata sambung bahasa Indonesia.
 */
export type Nama = { family: string; given: string };
export type Referensi = {
  jenis: "artikel" | "buku" | "bab" | "prosiding" | "skripsi" | "web" | "lain";
  penulis: Nama[];
  editor: Nama[];
  tahun: string;
  judul: string;
  /** Nama jurnal, judul buku untuk bab buku, atau judul prosiding. */
  wadah: string;
  volume: string;
  nomor: string;
  halaman: string;
  edisi: string;
  penerbit: string;
  /** Universitas untuk skripsi, tesis, dan disertasi. */
  lembaga: string;
  tingkat: string;
  doi: string;
  url: string;
};

const KOSONG: Referensi = {
  jenis: "lain",
  penulis: [],
  editor: [],
  tahun: "",
  judul: "",
  wadah: "",
  volume: "",
  nomor: "",
  halaman: "",
  edisi: "",
  penerbit: "",
  lembaga: "",
  tingkat: "",
  doi: "",
  url: "",
};

export function parseReferensi(text: string): Referensi[] {
  return /^\s*TY {2}-/m.test(text) ? parseRis(text) : parseBibtex(text);
}

// --- BibTeX ---------------------------------------------------------------

const BIB_JENIS: Record<string, Referensi["jenis"]> = {
  article: "artikel",
  book: "buku",
  inbook: "bab",
  incollection: "bab",
  inproceedings: "prosiding",
  conference: "prosiding",
  proceedings: "prosiding",
  phdthesis: "skripsi",
  mastersthesis: "skripsi",
  thesis: "skripsi",
  online: "web",
  electronic: "web",
  www: "web",
};

const ACCENT: Record<string, string> = { "'": "́", "`": "̀", '"': "̈", "^": "̂", "~": "̃", "=": "̄", ".": "̇", c: "̧", v: "̌", u: "̆", H: "̋" };

/** Perintah LaTeX yang lazim di ekspor Mendeley: aksen, \&, --, dan kurung kurawal. */
function latex(value: string) {
  return value
    .replace(/\\([`'"^~=.]|[cvuH](?=[{\s]))\s*\{?\s*([A-Za-z])\}?/g, (_, accent: string, letter: string) => letter + ACCENT[accent])
    .replace(/\\([&%$#_{}])/g, "$1")
    .replace(/\\[a-zA-Z]+\s*/g, "")
    .replace(/---/g, "—")
    .replace(/--/g, "–")
    .replace(/~/g, " ")
    .replace(/[{}]/g, "")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

function bibFields(body: string): Record<string, string> {
  const fields: Record<string, string> = {};
  let i = 0;
  while (i < body.length) {
    const name = /^[\s,]*([\w-]+)\s*=\s*/.exec(body.slice(i));
    if (!name) break;
    i += name[0].length;
    let value = "";
    if (body[i] === "{" || body[i] === '"') {
      const close = body[i] === "{" ? "}" : '"';
      let depth = 0;
      let j = i + 1;
      for (; j < body.length; j++) {
        const c = body[j];
        if (c === "\\") j++;
        else if (c === "{") depth++;
        else if (c === "}" && depth > 0) depth--;
        else if (c === close && depth === 0) break;
      }
      value = body.slice(i + 1, j);
      i = j + 1;
    } else {
      const end = body.indexOf(",", i);
      value = body.slice(i, end < 0 ? undefined : end);
      i = end < 0 ? body.length : end;
    }
    fields[name[1].toLowerCase()] = value.trim();
  }
  return fields;
}

/** "Pressman, Roger S. and {Badan Pusat Statistik}" menjadi dua nama; kurung kurawal menandai nama lembaga. */
function bibNames(value: string): Nama[] {
  const names: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "{") depth++;
    else if (value[i] === "}") depth--;
    else if (depth === 0 && /^\sand\s/i.test(value.slice(i, i + 5))) {
      names.push(value.slice(start, i));
      start = i + 5;
    }
  }
  names.push(value.slice(start));
  return names.map((name) => name.trim()).filter(Boolean).map((name) =>
    /^\{[^{}]*\}$/.test(name) ? { family: latex(name), given: "" } : splitName(latex(name)),
  );
}

function splitName(name: string): Nama {
  const comma = name.indexOf(",");
  if (comma >= 0) return { family: name.slice(0, comma).trim(), given: name.slice(comma + 1).trim() };
  const words = name.split(" ");
  return { family: words.pop() ?? "", given: words.join(" ") };
}

export function parseBibtex(text: string): Referensi[] {
  const refs: Referensi[] = [];
  const entry = /@(\w+)\s*\{/g;
  for (let match = entry.exec(text); match; match = entry.exec(text)) {
    let depth = 1;
    let i = entry.lastIndex;
    for (; i < text.length && depth > 0; i++) {
      if (text[i] === "\\") i++;
      else if (text[i] === "{") depth++;
      else if (text[i] === "}") depth--;
    }
    const body = text.slice(entry.lastIndex, i - 1);
    entry.lastIndex = i;
    const type = match[1].toLowerCase();
    if (type === "comment" || type === "string" || type === "preamble") continue;
    const f = bibFields(body.slice(body.indexOf(",") + 1));
    const get = (...keys: string[]) => latex(keys.map((key) => f[key]).find(Boolean) ?? "");
    refs.push({
      jenis: BIB_JENIS[type] ?? "lain",
      penulis: bibNames(f.author ?? ""),
      editor: bibNames(f.editor ?? ""),
      tahun: (get("year", "date").match(/\d{4}[a-z]?/) ?? [""])[0],
      judul: get("title"),
      wadah: get("journal", "journaltitle", "booktitle"),
      volume: get("volume"),
      nomor: get("number", "issue"),
      halaman: get("pages"),
      edisi: get("edition"),
      penerbit: get("publisher", "organization", "howpublished"),
      lembaga: get("school", "institution"),
      tingkat: type === "phdthesis" ? "Disertasi" : type === "mastersthesis" ? "Tesis" : get("type"),
      doi: get("doi"),
      url: get("url"),
    });
  }
  return refs;
}

// --- RIS ------------------------------------------------------------------

const RIS_JENIS: Record<string, Referensi["jenis"]> = {
  JOUR: "artikel",
  JFULL: "artikel",
  EJOUR: "artikel",
  MGZN: "artikel",
  BOOK: "buku",
  EBOOK: "buku",
  CHAP: "bab",
  ECHAP: "bab",
  CONF: "prosiding",
  CPAPER: "prosiding",
  THES: "skripsi",
  ELEC: "web",
  WEB: "web",
  BLOG: "web",
};

export function parseRis(text: string): Referensi[] {
  const refs: Referensi[] = [];
  let tags: Record<string, string[]> | null = null;
  for (const line of text.split(/\r?\n/)) {
    const match = /^([A-Z][A-Z0-9]) {2}-\s?(.*)$/.exec(line);
    if (!match) continue;
    const [, tag, raw] = match;
    const value = raw.trim();
    if (tag === "TY") tags = { TY: [value] };
    else if (tag === "ER") {
      if (tags) refs.push(fromRis(tags));
      tags = null;
    } else if (tags && value) (tags[tag] ??= []).push(value);
  }
  return refs;
}

function fromRis(tags: Record<string, string[]>): Referensi {
  const get = (...keys: string[]) => keys.map((key) => tags[key]?.[0]).find(Boolean) ?? "";
  const jenis = RIS_JENIS[get("TY")] ?? "lain";
  const awal = get("SP");
  const akhir = get("EP");
  return {
    ...KOSONG,
    jenis,
    penulis: (tags.AU ?? tags.A1 ?? []).map(splitName),
    editor: (tags.ED ?? (jenis === "bab" ? tags.A2 : undefined) ?? []).map(splitName),
    tahun: (get("PY", "Y1", "DA").match(/\d{4}/) ?? [""])[0],
    judul: get("TI", "T1", "CT"),
    wadah: get("T2", "JO", "JF", "JA", "BT", "J2"),
    volume: get("VL"),
    nomor: get("IS"),
    halaman: awal && akhir && awal !== akhir ? `${awal}–${akhir}` : awal,
    edisi: get("ET"),
    penerbit: get("PB"),
    lembaga: jenis === "skripsi" ? get("PB") : "",
    tingkat: jenis === "skripsi" ? get("M3") : "",
    doi: get("DO"),
    url: get("UR", "L2"),
  };
}

// --- Format APA -------------------------------------------------------------

function inisial(given: string) {
  return given
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word
        .split("-")
        .map((part) => `${part[0].toLocaleUpperCase("id")}.`)
        .join("-"),
    )
    .join(" ");
}

function namaApa({ family, given }: Nama) {
  return given ? `${family}, ${inisial(given)}` : family;
}

function daftarNama(names: Nama[], format: (nama: Nama) => string) {
  const list = names.map(format);
  if (list.length <= 1) return list.join("");
  // APA 7: sampai 20 penulis ditulis semua; lebih dari itu 19 pertama, elipsis, lalu penulis terakhir.
  if (list.length > 20) return `${list.slice(0, 19).join(", ")}, . . . ${list.at(-1)}`;
  return `${list.slice(0, -1).join(", ")}, & ${list.at(-1)}`;
}

/** Titik penutup, kecuali teksnya sudah berakhir dengan tanda baca. */
function tutup(text: string) {
  return /[.?!]$/.test(text) ? "" : ".";
}

export function formatApa(ref: Referensi): string {
  const e = escapeInline;
  const penulis = daftarNama(ref.penulis, namaApa) || ref.penerbit || ref.lembaga;
  const pembuka = penulis ? `${e(penulis)}${tutup(penulis)} ` : "";
  const tahun = `(${ref.tahun || "t.t."}). `;
  const judul = e(ref.judul);
  const judulMiring = `<i>${judul}</i>`;
  const penerbit = ref.penerbit && ref.penerbit !== penulis ? ` ${e(ref.penerbit)}${tutup(ref.penerbit)}` : "";
  const hlm = ref.halaman ? ` (hlm. ${e(ref.halaman)})` : "";

  let isi: string;
  switch (ref.jenis) {
    case "artikel": {
      const jurnal = [ref.wadah, ref.volume].filter(Boolean).map(e).join(", ");
      const nomor = ref.nomor ? `(${e(ref.nomor)})` : "";
      const halaman = ref.halaman ? `, ${e(ref.halaman)}` : "";
      isi = `${judul}${tutup(ref.judul)}${jurnal ? ` <i>${jurnal}</i>${nomor}${halaman}.` : ""}`;
      break;
    }
    case "buku":
      isi = `${judulMiring}${ref.edisi ? ` (Ed. ke-${e(ref.edisi.replace(/\D+$/, ""))})` : ""}${tutup(ref.judul)}${penerbit}`;
      break;
    case "bab": {
      const editor = ref.editor.length
        ? `${daftarNama(ref.editor, ({ family, given }) => (given ? `${inisial(given)} ${family}` : family))} (${ref.editor.length > 1 ? "Eds." : "Ed."}), `
        : "";
      isi = `${judul}${tutup(ref.judul)} Dalam ${e(editor)}<i>${e(ref.wadah)}</i>${hlm}.${penerbit}`;
      break;
    }
    case "prosiding":
      isi = `${judul}${tutup(ref.judul)}${ref.wadah ? ` Dalam <i>${e(ref.wadah)}</i>${hlm}.` : ""}${penerbit}`;
      break;
    case "skripsi":
      isi = `${judulMiring} [${e([ref.tingkat || "Skripsi", ref.lembaga].filter(Boolean).join(", "))}].`;
      break;
    default:
      isi = `${judulMiring}${tutup(ref.judul)}${penerbit}`;
  }
  const tautan = ref.doi ? (/^https?:/.test(ref.doi) ? ref.doi : `https://doi.org/${ref.doi}`) : ref.url;
  return `${pembuka}${tahun}${isi}${tautan ? ` ${e(tautan)}` : ""}`.replace(/\s+/g, " ").trim();
}

// --- Sitasi -----------------------------------------------------------------

export type Sitasi = { nama: string[]; tahun: string };

const TAHUN = /\((\d{4}[a-z]?|t\.t\.|n\.d\.)\)|(?:^|[.,]\s+)(\d{4}[a-z]?)[.,]/u;

/** Nama penulis dan tahun dari entri daftar pustaka (teks polos), baik APA maupun "Nama. Tahun. Judul." */
export function sitasiPustaka(entri: string): Sitasi | null {
  const match = TAHUN.exec(entri);
  if (!match) return null;
  const penulis = entri.slice(0, match.index).replace(/[\s.,]+$/, "");
  // "dan" hanya pemisah jika diikuti nama berinisial, supaya "Kementerian Pendidikan dan Kebudayaan" tetap utuh.
  const nama = penulis
    .split(/\s*,?\s*(?:&|\bdan\b(?=\s+[^,.]+,\s*\p{Lu}\.))\s*/u)
    .flatMap((part) => part.split(/\.,\s*/))
    .map((part) => part.split(",")[0].trim())
    .filter(Boolean);
  return nama.length > 0 ? { nama, tahun: match[1] ?? match[2] } : null;
}

export function labelSitasi({ nama, tahun }: Sitasi, gaya: "kurung" | "naratif") {
  const siapa =
    nama.length === 1 ? nama[0] : nama.length === 2 ? `${nama[0]} ${gaya === "kurung" ? "&" : "dan"} ${nama[1]}` : `${nama[0]} dkk.`;
  return gaya === "kurung" ? `(${siapa}, ${tahun})` : `${siapa} (${tahun})`;
}

const NAMA = String.raw`\p{Lu}[\p{L}'’-]*`;
const KURUNG = /\(([^()]*\d{4}[a-z]?[^()]*)\)/gu;
const DALAM_KURUNG = new RegExp(String.raw`^\s*(?:\p{Ll}+\s+)*(${NAMA}(?:\s+${NAMA})*)(?:\s+(?:dkk\.?|et al\.?)|\s*(?:&|dan)\s+[^,]+)?,\s*(\d{4}[a-z]?)\b`, "u");
const NARATIF = new RegExp(String.raw`(${NAMA})(?:\s+(?:dkk\.?|et al\.?|(?:dan|&)\s+${NAMA}))?\s+\((\d{4}[a-z]?)(?:[:,][^)]*)?\)`, "gu");

/** Sitasi di sebuah paragraf: "(Sugiyono, 2019)", "(A & B, 2020; C dkk., 2021)", atau "Sugiyono (2019)". */
export function sitasiDalam(teks: string): { nama: string; tahun: string }[] {
  const found: { nama: string; tahun: string }[] = [];
  for (const [, isi] of teks.matchAll(KURUNG)) {
    for (const bagian of isi.split(";")) {
      const match = DALAM_KURUNG.exec(bagian);
      if (match) found.push({ nama: match[1], tahun: match[2] });
    }
  }
  for (const match of teks.matchAll(NARATIF)) found.push({ nama: match[1], tahun: match[2] });
  return found;
}

const normal = (nama: string) => nama.toLocaleLowerCase("id").replace(/[^\p{L}\s]/gu, "").trim();

function cocok(entri: Sitasi, nama: string, tahun: string) {
  if (entri.tahun !== tahun) return false;
  const a = normal(entri.nama[0]);
  const b = normal(nama);
  return a === b || a.split(/\s+/).includes(b) || b.split(/\s+/).includes(a);
}

/**
 * Mencocokkan sitasi di naskah dengan daftar pustaka: berapa kali tiap entri disitasi,
 * dan sitasi mana yang tidak punya entri. Pencocokan memakai nama penulis pertama dan tahun.
 */
export function periksaSitasi(isi: readonly string[], pustaka: readonly string[]) {
  const entri = pustaka.map((teks) => ({ teks, sitasi: sitasiPustaka(teks), jumlah: 0 }));
  const tanpaEntri = new Map<string, { label: string; paragraf: number }>();
  isi.forEach((teks, paragraf) => {
    for (const { nama, tahun } of sitasiDalam(teks)) {
      const hits = entri.filter(({ sitasi }) => sitasi && cocok(sitasi, nama, tahun));
      for (const hit of hits) hit.jumlah++;
      const label = `${nama}, ${tahun}`;
      if (hits.length === 0 && !tanpaEntri.has(label)) tanpaEntri.set(label, { label, paragraf });
    }
  });
  return { entri, tanpaEntri: [...tanpaEntri.values()] };
}
