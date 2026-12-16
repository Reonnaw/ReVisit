import type { PracticeResult } from "@/lib/generated/prisma/enums";

type Attempt = { bab: number; hasil: PracticeResult; durasiDetik: number };

// Di bawah ini, satu jawaban meleset sudah membuat bab terlihat lemah.
const MIN_ATTEMPTS = 3;

/** Ringkasan jawaban per bab, dan bab yang paling sering belum lancar (null jika belum cukup data). */
export function practiceProgress(attempts: Attempt[]) {
  const babs = [...new Set(attempts.map(({ bab }) => bab))]
    .sort((a, b) => a - b)
    .map((bab) => {
      const list = attempts.filter((attempt) => attempt.bab === bab);
      const count = (hasil: PracticeResult) => list.filter((attempt) => attempt.hasil === hasil).length;
      return {
        bab,
        total: list.length,
        BISA: count("BISA"),
        RAGU: count("RAGU"),
        BELUM: count("BELUM"),
        rataDetik: Math.round(list.reduce((sum, { durasiDetik }) => sum + durasiDetik, 0) / list.length),
      };
    });

  const share = ({ BISA, total }: (typeof babs)[number]) => (total - BISA) / total;
  const [weakest] = babs
    .filter((entry) => entry.total >= MIN_ATTEMPTS && entry.BISA < entry.total)
    .sort((a, b) => share(b) - share(a) || b.total - a.total);
  return { babs, terlemah: weakest ?? null };
}
