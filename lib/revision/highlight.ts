import { type Mark, parseInline } from "../skripsi/inline";

export type Piece = {
  text: string;
  marks: readonly Mark[];
  /** Komentar yang kutipannya mencakup potongan ini. */
  ids: string[];
  /** Komentar yang kutipannya berakhir di potongan ini, tempat nomornya ditampilkan. */
  ends: string[];
};

/**
 * Memecah teks berformat menjadi potongan dengan format hurufnya dan komentar yang
 * menyorotnya. Kutipan dicari di teks polos; yang tidak ditemukan diabaikan.
 */
export function commentPieces(teks: string, items: readonly { id: string; kutipan: string }[]): Piece[] {
  const runs = parseInline(teks);
  const plain = runs.map((run) => run.text).join("");
  const ranges = items.flatMap(({ id, kutipan }) => {
    const start = kutipan ? plain.indexOf(kutipan) : -1;
    return start >= 0 ? [{ id, start, end: start + kutipan.length }] : [];
  });

  const runStarts: number[] = [];
  let position = 0;
  for (const run of runs) {
    runStarts.push(position);
    position += run.text.length;
  }
  const cuts = [...new Set([...runStarts, plain.length, ...ranges.flatMap(({ start, end }) => [start, end])])].sort(
    (a, b) => a - b,
  );

  const pieces: Piece[] = [];
  let runIndex = 0;
  for (let k = 0; k < cuts.length - 1; k++) {
    const [from, to] = [cuts[k], cuts[k + 1]];
    if (from === to) continue;
    while (runIndex + 1 < runs.length && runStarts[runIndex + 1] <= from) runIndex++;
    pieces.push({
      text: plain.slice(from, to),
      marks: runs[runIndex].marks,
      ids: ranges.filter(({ start, end }) => start <= from && to <= end).map(({ id }) => id),
      ends: ranges.filter(({ end }) => end === to).map(({ id }) => id),
    });
  }
  return pieces;
}
