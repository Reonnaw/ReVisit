/**
 * Huruf tebal, miring, superskrip, dan subskrip disimpan di teks paragraf sebagai tag
 * pendek <b>, <i>, <sup>, <sub>. Pencocokan versi, kutipan komentar, dan diff memakai
 * teks polosnya, jadi memiringkan istilah asing tidak dihitung sebagai mengubah isi.
 */
export type Mark = "b" | "i" | "sup" | "sub";
export type Run = { text: string; marks: readonly Mark[] };

const ORDER: readonly Mark[] = ["b", "i", "sup", "sub"];
// "&lt;" hanya dipakai untuk "<" yang kebetulan berbentuk tag, misalnya teks tentang HTML.
const TOKEN = /<(\/?)(b|i|sup|sub)>|&lt;(?=\/?(?:b|i|sup|sub)>)/gi;
const LOOKS_LIKE_TAG = /<(?=\/?(?:b|i|sup|sub)>)/gi;

function sameMarks(a: readonly Mark[], b: readonly Mark[]) {
  return a.length === b.length && a.every((mark, i) => mark === b[i]);
}

function pushRun(runs: { text: string; marks: readonly Mark[] }[], text: string, marks: readonly Mark[]) {
  if (!text) return;
  const last = runs.at(-1);
  if (last && sameMarks(last.marks, marks)) last.text += text;
  else runs.push({ text, marks });
}

export function parseInline(teks: string): Run[] {
  if (!teks.includes("<") && !teks.includes("&lt;")) return teks ? [{ text: teks, marks: [] }] : [];
  const runs: { text: string; marks: readonly Mark[] }[] = [];
  const depth: Record<Mark, number> = { b: 0, i: 0, sup: 0, sub: 0 };
  const marks = () => ORDER.filter((mark) => depth[mark] > 0);
  let cursor = 0;
  for (const match of teks.matchAll(TOKEN)) {
    pushRun(runs, teks.slice(cursor, match.index), marks());
    cursor = match.index + match[0].length;
    if (match[0].startsWith("&")) {
      pushRun(runs, "<", marks());
      continue;
    }
    const mark = match[2].toLowerCase() as Mark;
    depth[mark] = Math.max(0, depth[mark] + (match[1] ? -1 : 1));
  }
  pushRun(runs, teks.slice(cursor), marks());
  return runs;
}

export function toMarkup(runs: readonly Run[]): string {
  const merged: { text: string; marks: readonly Mark[] }[] = [];
  for (const { text, marks } of runs) pushRun(merged, text, ORDER.filter((mark) => marks.includes(mark)));
  return merged
    .map(({ text, marks }) => {
      const escaped = text.replace(LOOKS_LIKE_TAG, "&lt;");
      // Spasi di tepi diletakkan di luar tag, supaya teks bisa dipangkas tanpa merusak tag.
      const [, lead, core, trail] = escaped.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
      if (!core || marks.length === 0) return escaped;
      const open = marks.map((mark) => `<${mark}>`).join("");
      const close = [...marks].reverse().map((mark) => `</${mark}>`).join("");
      return `${lead}${open}${core}${close}${trail}`;
    })
    .join("");
}

export function plainInline(teks: string): string {
  return parseInline(teks)
    .map((run) => run.text)
    .join("");
}

/** Potongan teks berformat dari posisi `start` sampai `end` pada teks polosnya. */
export function sliceInline(teks: string, start: number, end = Infinity): string {
  const out: Run[] = [];
  let position = 0;
  for (const run of parseInline(teks)) {
    const from = Math.max(start - position, 0);
    const to = Math.min(end - position, run.text.length);
    if (from < to) out.push({ text: run.text.slice(from, to), marks: run.marks });
    position += run.text.length;
  }
  return toMarkup(out);
}

export function upperInline(teks: string): string {
  return toMarkup(parseInline(teks).map((run) => ({ ...run, text: run.text.toLocaleUpperCase("id") })));
}

/** Teks polos tanpa format, sebagai teks berformat yang aman disimpan. */
export function escapeInline(text: string): string {
  return toMarkup([{ text, marks: [] }]);
}
