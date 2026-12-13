export type DiffPart = { type: "same" | "added" | "removed"; text: string };

// Setiap token adalah satu kata beserta spasi sesudahnya, supaya teks bisa disusun ulang.
function tokenize(teks: string) {
  return teks.match(/\S+\s*/g) ?? [];
}

/** Perbandingan per kata (LCS). Perbedaan spasi saja tidak dianggap perubahan. */
export function diffWords(oldText: string, newText: string): DiffPart[] {
  const a = tokenize(oldText);
  const b = tokenize(newText);
  const keyA = a.map((token) => token.trimEnd());
  const keyB = b.map((token) => token.trimEnd());

  // lcs[i][j] = panjang LCS dari a[i..] dan b[j..]
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = keyA[i] === keyB[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const parts: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = parts.at(-1);
    if (last?.type === type) last.text += text;
    else parts.push({ type, text });
  };

  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (keyA[i] === keyB[j]) {
      push("same", b[j]);
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      push("removed", a[i++]);
    } else {
      push("added", b[j++]);
    }
  }
  while (i < a.length) push("removed", a[i++]);
  while (j < b.length) push("added", b[j++]);
  return parts;
}
