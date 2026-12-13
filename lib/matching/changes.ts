import { type DiffPart, diffWords } from "./diff";

export type ChangeRow =
  | { kind: "same" | "new" | "deleted"; bab: number; teks: string }
  | { kind: "modified"; bab: number; parts: DiffPart[] };

type OldParagraph = { id: string; bab: number; teks: string };
type NewParagraph = { bab: number; teks: string; fromId: string | null };

/**
 * Menyusun daftar perubahan dari versi lama ke versi baru. Paragraf yang dihapus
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
    deletedAfter.set(anchor, [...(deletedAfter.get(anchor) ?? []), { kind: "deleted", bab, teks }]);
  }

  const rows: ChangeRow[] = [...(deletedAfter.get(-1) ?? [])];
  newParas.forEach(({ bab, teks, fromId }, i) => {
    const old = fromId ? oldById.get(fromId) : undefined;
    if (!old) rows.push({ kind: "new", bab, teks });
    else if (old.teks === teks) rows.push({ kind: "same", bab, teks });
    else rows.push({ kind: "modified", bab, parts: diffWords(old.teks, teks) });
    rows.push(...(deletedAfter.get(i) ?? []));
  });
  return rows;
}

export function countChanges(rows: ChangeRow[]) {
  const counts = { same: 0, modified: 0, new: 0, deleted: 0 };
  for (const row of rows) counts[row.kind]++;
  return counts;
}
