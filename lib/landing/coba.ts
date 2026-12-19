import { type DiffPart, diffWords } from "../matching/diff";
import { MIN_SIMILARITY, similarity } from "../matching/match";
import { normalizeText } from "../matching/normalize";

export type HasilCoba = {
  jenis: "sama" | "dikenali" | "baru" | "dihapus";
  /** Kemiripan kata 0 sampai 100. */
  persen: number;
  parts: DiffPart[];
};

/** Yang terjadi pada satu paragraf saat versi baru dikirim, memakai aturan yang sama dengan aplikasinya. */
export function cobaRevisi(lama: string, baru: string): HasilCoba {
  const parts = diffWords(lama, baru);
  if (!baru.trim()) return { jenis: "dihapus", persen: 0, parts };
  const skor = similarity(normalizeText(lama), normalizeText(baru));
  const jenis = parts.every(({ type }) => type === "same") ? "sama" : skor >= MIN_SIMILARITY ? "dikenali" : "baru";
  return { jenis, persen: Math.floor(skor * 100), parts };
}
