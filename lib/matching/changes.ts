import { plainText } from "../skripsi/format";
import { type DiffPart, diffWords } from "./diff";

export type ChangeRow =
  | { kind: "same" | "new" | "deleted"; bab: number; teks: string }
  | { kind: "modified"; bab: number; parts: DiffPart[] };

type OldParagraph = { id: string; bab: number; teks: string };
type NewParagraph = { bab: number; teks: string; fromId: string | null };

/**
 * Menyusun daftar perubahan dari versi lama ke versi baru, dibandingkan sebagai teks
 * polos: memiringkan istilah saja tidak dihitung perubahan. Paragraf yang dihapus
 * diletakkan sesudah paragraf baru yang memasangkan paragraf lama sebelumnya.
 */
export function buildChangeRows(oldParas: OldParagraph[], newParas: NewParagraph[]): ChangeRow[] {
  const oldById = new Map(oldParas.map((paragraph) => [paragraph.id, paragraph]));
  const newIndexOfOld = new Map<string, number>();
  newParas.forEach(({ fromId }, i) => {
    if (fromId && oldById.has(fromId)) newIndexOfOld.set(fromId, i);
  });

  const deletedAfter = new Map<number, ChangeRow[]>();
  let anchor = -1;
  for (const { id, bab, teks } of oldParas) {
    const matched = newIndexOfOld.get(id);
    if (matched !== undefined) {
      anchor = matched;
      continue;
    }
    deletedAfter.set(anchor, [...(deletedAfter.get(anchor) ?? []), { kind: "deleted", bab, teks: plainText(teks) }]);
  }

  const rows: ChangeRow[] = [...(deletedAfter.get(-1) ?? [])];
  newParas.forEach(({ bab, teks, fromId }, i) => {
    const old = fromId ? oldById.get(fromId) : undefined;
    const plain = plainText(teks);
    const oldPlain = old && plainText(old.teks);
    if (oldPlain === undefined) rows.push({ kind: "new", bab, teks: plain });
    else if (oldPlain === plain) rows.push({ kind: "same", bab, teks: plain });
    else rows.push({ kind: "modified", bab, parts: diffWords(oldPlain, plain) });
    rows.push(...(deletedAfter.get(i) ?? []));
  });
  return rows;
}

export function countChanges(rows: ChangeRow[]) {
  const counts = { same: 0, modified: 0, new: 0, deleted: 0 };
  for (const row of rows) counts[row.kind]++;
  return counts;
}
