export type MatchInput = { hash: string; teksNormal: string };

/** Paragraf yang kemiripannya di bawah ini dianggap paragraf baru. */
export const MIN_SIMILARITY = 0.5;

function words(teksNormal: string) {
  return teksNormal.split(" ").filter(Boolean);
}

/** Koefisien Dice atas kumpulan kata (kata berulang dihitung), 0 sampai 1. */
export function similarity(a: string, b: string): number {
  const wordsA = words(a);
  const wordsB = words(b);
  if (wordsA.length + wordsB.length === 0) return 1;

  const counts = new Map<string, number>();
  for (const word of wordsA) counts.set(word, (counts.get(word) ?? 0) + 1);
  let shared = 0;
  for (const word of wordsB) {
    const count = counts.get(word);
    if (count) {
      shared++;
      counts.set(word, count - 1);
    }
  }
  return (2 * shared) / (wordsA.length + wordsB.length);
}

/**
 * Memasangkan paragraf versi baru dengan paragraf versi sebelumnya. Hasilnya
 * indeks paragraf lama untuk setiap paragraf baru, atau null jika paragrafnya baru.
 * `hints` adalah pasangan yang sudah pasti (dari editor) dan dipakai lebih dulu.
 */
export function matchParagraphs(
  oldParas: MatchInput[],
  newParas: MatchInput[],
  hints: (number | null)[] = [],
): (number | null)[] {
  const result: (number | null)[] = newParas.map(() => null);
  const usedOld = new Set<number>();

  hints.forEach((old, i) => {
    if (old === null || i >= newParas.length || !oldParas[old] || usedOld.has(old)) return;
    result[i] = old;
    usedOld.add(old);
  });

  // Teks yang sama persis dipasangkan berurutan, supaya penanda seperti [Tabel] tidak tertukar.
  const byHash = new Map<string, number[]>();
  oldParas.forEach(({ hash }, old) => {
    if (!usedOld.has(old)) byHash.set(hash, [...(byHash.get(hash) ?? []), old]);
  });
  newParas.forEach(({ hash }, i) => {
    if (result[i] !== null) return;
    const old = byHash.get(hash)?.shift();
    if (old === undefined) return;
    result[i] = old;
    usedOld.add(old);
  });

  const candidates: [score: number, i: number, old: number][] = [];
  newParas.forEach(({ teksNormal }, i) => {
    if (result[i] !== null) return;
    oldParas.forEach((oldPara, old) => {
      if (usedOld.has(old)) return;
      const score = similarity(oldPara.teksNormal, teksNormal);
      if (score >= MIN_SIMILARITY) candidates.push([score, i, old]);
    });
  });
  candidates.sort((a, b) => b[0] - a[0]);
  for (const [, i, old] of candidates) {
    if (result[i] !== null || usedOld.has(old)) continue;
    result[i] = old;
    usedOld.add(old);
  }
  return result;
}
