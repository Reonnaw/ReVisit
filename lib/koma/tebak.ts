import { BLANK, makeCloze } from "../practice/cloze";

export type Ronde = { id: string; bab: number; sebelum: string; sesudah: string; jawaban: string };

const JUMLAH_RONDE = 8;
const KATA_SEBELUM = 30;
const KATA_SESUDAH = 20;
/** Setelah sekian tebakan meleset, Koma pindah sendiri. */
const BATAS_MELESET = 4;

/** Paragraf skripsi yang satu katanya diduduki Koma, diacak, dengan konteks secukupnya di sekitar kata itu. */
export function buatRonde(paragraphs: { id: string; bab: number; teks: string }[], acak = Math.random): Ronde[] {
  return paragraphs
    .flatMap(({ id, bab, teks }) => {
      const cloze = makeCloze(teks);
      if (!cloze) return [];
      const posisi = cloze.depan.indexOf(BLANK);
      const awal = cloze.depan.slice(0, posisi).split(" ");
      const akhir = cloze.depan.slice(posisi + BLANK.length).split(" ");
      return {
        id,
        bab,
        sebelum: (awal.length > KATA_SEBELUM ? "… " : "") + awal.slice(-KATA_SEBELUM).join(" "),
        sesudah: akhir.slice(0, KATA_SESUDAH).join(" ") + (akhir.length > KATA_SESUDAH ? " …" : ""),
        jawaban: cloze.jawaban,
        urutan: acak(),
      };
    })
    .sort((a, b) => a.urutan - b.urutan)
    .slice(0, JUMLAH_RONDE)
    .map(({ id, bab, sebelum, sesudah, jawaban }) => ({ id, bab, sebelum, sesudah, jawaban }));
}

export function tebakanBetul(tebakan: string, jawaban: string) {
  return tebakan.trim().toLowerCase() === jawaban.toLowerCase();
}

/** Huruf depan yang terlihat setiap kali Koma bergeser; null berarti dia sudah pindah dan katanya terbuka. */
export function hurufTerlihat(jawaban: string, meleset: number): string | null {
  return meleset >= Math.min(BATAS_MELESET, jawaban.length) ? null : jawaban.slice(0, meleset);
}
