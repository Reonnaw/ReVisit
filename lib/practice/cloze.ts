export const BLANK = "_____";

const STOPWORDS = new Set(
  "yang dan dengan untuk dalam pada dari kepada terhadap sebagai adalah merupakan tersebut karena sehingga namun tetapi bahwa secara antara melalui setelah sebelum ketika apabila bagaimana mengapa penelitian".split(" "),
);

/**
 * Kartu isian: satu kata penting di paragraf dikosongkan. Angka didahulukan
 * (jumlah responden, lama penelitian) karena sering ditanyakan saat sempro.
 * Tahun di dalam kurung dilewati karena biasanya bagian dari sitasi.
 */
export function makeCloze(teks: string): { depan: string; jawaban: string } | null {
  const words = teks.split(" ");
  if (words.length < 12) return null;

  const core = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  const isCitation = (word: string) => word.startsWith("(") || word.endsWith(")") || word.endsWith("),");

  let index = words.findIndex((word, i) => i > 0 && /\d/.test(core(word)) && !isCitation(word));
  if (index < 0) {
    let longest = 0;
    words.forEach((word, i) => {
      const clean = core(word);
      if (i === 0 || !/^\p{L}+$/u.test(clean) || STOPWORDS.has(clean.toLowerCase())) return;
      if (clean.length >= 7 && clean.length > longest) {
        longest = clean.length;
        index = i;
      }
    });
  }
  if (index < 0) return null;

  const jawaban = core(words[index]);
  const blanked = [...words];
  blanked[index] = words[index].replace(jawaban, BLANK);
  return { depan: blanked.join(" "), jawaban };
}
