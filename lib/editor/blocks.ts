import { blockKinds, isPlaceholder, parseObjek, plainText } from "../skripsi/format";
import { escapeInline, plainInline, sliceInline } from "../skripsi/inline";

/**
 * Satu paragraf di editor. `fromId` adalah paragraf versi dasar asalnya, null jika baru.
 * `judul` menandai judul bab atau judul bagian; ditetapkan saat dimuat dan lewat menu,
 * tidak dari ketikan, supaya paragraf tidak berpindah halaman di tengah mengetik.
 */
export type Block = { key: string; fromId: string | null; bab: number; teks: string; judul?: boolean };

export type EditorState = {
  blocks: Block[];
  past: Block[][];
  future: Block[][];
  /** Ketikan di paragraf yang sama dalam jeda singkat digabung jadi satu langkah urung. */
  typing: { key: string; since: number } | null;
  /** Posisi kursor (pada teks polos, tanpa tag format) yang harus dipasang setelah render berikutnya. */
  focus: { key: string; offset: number } | null;
};

export type EditorAction =
  | { type: "edit"; key: string; teks: string; now: number }
  | { type: "set"; key: string; teks: string; judul: boolean }
  | { type: "split"; key: string; start: number; end: number; newKey: string }
  | { type: "mergeBackward"; key: string }
  | { type: "mergeForward"; key: string }
  | { type: "paste"; key: string; start: number; end: number; lines: string[]; newKeys: string[] }
  | { type: "remove"; key: string }
  | { type: "insert"; after: string | null; blocks: Block[]; focus: EditorState["focus"] }
  | { type: "addChapter"; newKeys: [string, string] }
  | { type: "addSection"; judul: string; position: "awal" | "akhir"; newKeys: [string, string] }
  /** Entri baru masuk ke DAFTAR PUSTAKA (dibuat jika belum ada), lalu seluruh entri diurutkan menurut abjad. */
  | { type: "addPustaka"; entries: string[]; newKeys: string[] }
  | { type: "replace"; blocks: Block[] }
  | { type: "undo" }
  | { type: "redo" };

/** Bagian di luar bab menurut urutan yang umum dalam pedoman skripsi. */
export const BAGIAN = {
  awal: ["HALAMAN PENGESAHAN", "PERNYATAAN KEASLIAN", "KATA PENGANTAR", "ABSTRAK", "ABSTRACT"],
  akhir: ["DAFTAR PUSTAKA", "LAMPIRAN"],
} as const;

const HISTORY_LIMIT = 100;
const PUSTAKA_TITLE = /PUSTAKA|REFERENSI|REFERENCES|BIBLIOGRAFI/;

/** Entri pustaka yang sama walau beda format huruf atau tanda baca. */
export function pustakaKey(teks: string) {
  return plainText(teks).toLocaleLowerCase("id").replace(/[^\p{L}\p{N}]+/gu, "");
}

/** Posisi bagian baru sesuai urutan pedoman, misalnya KATA PENGANTAR sebelum ABSTRAK yang sudah ada. */
function sectionIndex(blocks: Block[], judul: string, position: "awal" | "akhir") {
  const order: readonly string[] = BAGIAN[position];
  const rank = order.indexOf(judul);
  const firstChapter = blocks.findIndex((block) => block.bab > 0);
  const lastChapter = blocks.findLastIndex((block) => block.bab > 0);
  const inPlace = (i: number) => (position === "awal" ? firstChapter < 0 || i < firstChapter : i > lastChapter);
  const later = blocks.findIndex(
    (block, i) => inPlace(i) && block.judul && block.bab === 0 && order.indexOf(plainInline(block.teks).trim()) > rank,
  );
  return later >= 0 ? later : position === "awal" && firstChapter >= 0 ? firstChapter : blocks.length;
}
const TYPING_GROUP_MS = 1500;

/**
 * Menandai judul yang dikenali dari teks, lalu memberi setiap bab tanpa judul
 * kolom judul kosong. Judul kosong tidak ikut disimpan.
 */
export function prepareBlocks(blocks: Block[], newKey: () => string): Block[] {
  const kinds = blockKinds(blocks);
  return blocks.flatMap((block, i) => {
    const judul = kinds[i] === "judulBab" || kinds[i] === "judulBagian";
    const first = i === 0 || blocks[i - 1].bab !== block.bab;
    const prepared = { ...block, judul };
    return first && block.bab > 0 && !judul
      ? [{ key: newKey(), fromId: null, bab: block.bab, teks: "", judul: true }, prepared]
      : [prepared];
  });
}

export function initialEditorState(blocks: Block[]): EditorState {
  return { blocks, past: [], future: [], typing: null, focus: null };
}

function commit(state: EditorState, blocks: Block[], focus: EditorState["focus"]): EditorState {
  return { blocks, past: [...state.past, state.blocks].slice(-HISTORY_LIMIT), future: [], typing: null, focus };
}

const length = (teks: string) => plainInline(teks).length;

/** Tabel, gambar, persamaan, dan penanda dari Word tidak bisa dipotong atau digabung seperti paragraf. */
function isAtom(teks: string) {
  return isPlaceholder(teks) || parseObjek(teks) !== null;
}

function join(a: string, b: string) {
  if (!a || !b || /\s$/.test(a) || /^\s/.test(b)) return a + b;
  return `${a} ${b}`;
}

function splice(blocks: Block[], start: number, deleteCount: number, ...items: Block[]) {
  const copy = [...blocks];
  copy.splice(start, deleteCount, ...items);
  return copy;
}

/** Menggabungkan paragraf `index` ke paragraf sebelumnya, seperti Backspace di awal paragraf. */
function mergeIntoPrevious(state: EditorState, index: number): EditorState {
  const prev = state.blocks[index - 1];
  const cur = state.blocks[index];
  if (!prev || !cur || prev.bab !== cur.bab) return state;
  const prevFixed = prev.judul || isAtom(prev.teks);
  const curFixed = cur.judul || isAtom(cur.teks);
  if (!prevFixed && prev.teks === "") {
    return commit(state, splice(state.blocks, index - 1, 1), { key: cur.key, offset: 0 });
  }
  // Isi tidak digabung ke judul, tabel, atau gambar; paragraf kosong di bawahnya cukup dihapus.
  if (prevFixed || curFixed) {
    if (curFixed || cur.teks !== "") return state;
    return commit(state, splice(state.blocks, index, 1), { key: prev.key, offset: isAtom(prev.teks) ? 0 : length(prev.teks) });
  }
  const teks = join(prev.teks, cur.teks);
  // Paragraf hasil gabungan tetap memakai asal paragraf atas, supaya komentarnya ikut.
  const merged = { ...prev, fromId: prev.fromId ?? cur.fromId, teks };
  return commit(state, splice(state.blocks, index - 1, 2, merged), {
    key: prev.key,
    offset: length(teks) - length(cur.teks),
  });
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  if (action.type === "undo") {
    const previous = state.past.at(-1);
    if (!previous) return state;
    return { blocks: previous, past: state.past.slice(0, -1), future: [state.blocks, ...state.future], typing: null, focus: null };
  }
  if (action.type === "redo") {
    const [next, ...rest] = state.future;
    if (!next) return state;
    return { blocks: next, past: [...state.past, state.blocks], future: rest, typing: null, focus: null };
  }
  if (action.type === "replace") return commit(state, action.blocks, null);
  if (action.type === "addChapter") {
    const bab = Math.max(0, ...state.blocks.map((block) => block.bab)) + 1;
    const [titleKey, bodyKey] = action.newKeys;
    // Bab baru masuk sebelum bagian akhir seperti DAFTAR PUSTAKA.
    const at = state.blocks.findLastIndex((block) => block.bab > 0) + 1 || state.blocks.length;
    const added = [
      { key: titleKey, fromId: null, bab, teks: "", judul: true },
      { key: bodyKey, fromId: null, bab, teks: "" },
    ];
    return commit(state, splice(state.blocks, at, 0, ...added), { key: titleKey, offset: 0 });
  }
  if (action.type === "insert") {
    const at = action.after === null ? state.blocks.length : state.blocks.findIndex((block) => block.key === action.after) + 1;
    if (at === 0) return state;
    return commit(state, splice(state.blocks, at, 0, ...action.blocks), action.focus);
  }
  if (action.type === "addSection") {
    const [titleKey, bodyKey] = action.newKeys;
    const at = sectionIndex(state.blocks, action.judul, action.position);
    const added = [
      { key: titleKey, fromId: null, bab: 0, teks: action.judul, judul: true },
      { key: bodyKey, fromId: null, bab: 0, teks: "" },
    ];
    return commit(state, splice(state.blocks, at, 0, ...added), { key: bodyKey, offset: 0 });
  }

  if (action.type === "addPustaka") {
    const kinds = blockKinds(state.blocks);
    const keys = [...action.newKeys];
    let blocks = state.blocks;
    let title = kinds.findIndex((kind, i) => kind === "judulBagian" && PUSTAKA_TITLE.test(plainText(state.blocks[i].teks)));
    let end = title + 1;
    if (title < 0) {
      title = sectionIndex(blocks, "DAFTAR PUSTAKA", "akhir");
      blocks = splice(blocks, title, 0, { key: keys.shift()!, fromId: null, bab: 0, teks: "DAFTAR PUSTAKA", judul: true });
      end = title + 1;
    } else {
      while (kinds[end] === "pustaka") end++;
    }
    const existing = blocks.slice(title + 1, end).filter(({ teks }) => teks.trim());
    const seen = new Set(existing.map(({ teks }) => pustakaKey(teks)));
    const fresh = action.entries
      .filter((teks) => !seen.has(pustakaKey(teks)) && seen.add(pustakaKey(teks)))
      .map((teks) => ({ key: keys.shift()!, fromId: null, bab: 0, teks }));
    if (fresh.length === 0) return state;
    const sorted = [...existing, ...fresh].sort((a, b) => plainText(a.teks).localeCompare(plainText(b.teks), "id", { sensitivity: "base" }));
    return commit(state, splice(blocks, title + 1, end - title - 1, ...sorted), null);
  }

  const index = state.blocks.findIndex((block) => block.key === action.key);
  const block = state.blocks[index];
  if (!block) return state;

  switch (action.type) {
    case "edit": {
      const blocks = splice(state.blocks, index, 1, { ...block, teks: action.teks });
      const sameGroup = state.typing?.key === action.key && action.now - state.typing.since < TYPING_GROUP_MS;
      if (sameGroup) return { ...state, blocks, future: [], focus: null };
      return { ...commit(state, blocks, null), typing: { key: action.key, since: action.now } };
    }
    case "set": {
      const blocks = splice(state.blocks, index, 1, { ...block, teks: action.teks, judul: action.judul });
      return commit(state, blocks, { key: block.key, offset: length(action.teks) });
    }
    case "split": {
      const fresh = { key: action.newKey, fromId: null, bab: block.bab, teks: "" };
      // Enter di judul, tabel, atau gambar selalu membuka paragraf isi di bawahnya, tanpa memotongnya.
      if (block.judul || isAtom(block.teks)) return commit(state, splice(state.blocks, index + 1, 0, fresh), { key: fresh.key, offset: 0 });
      // Enter di awal paragraf mendorong paragrafnya ke bawah; asal paragraf tidak berpindah.
      if (action.start === 0 && action.end === 0 && block.teks !== "") {
        return commit(state, splice(state.blocks, index, 0, fresh), { key: block.key, offset: 0 });
      }
      const before = { ...block, teks: sliceInline(block.teks, 0, action.start).trimEnd() };
      const after = { ...fresh, teks: sliceInline(block.teks, action.end).trimStart() };
      return commit(state, splice(state.blocks, index, 1, before, after), { key: after.key, offset: 0 });
    }
    case "mergeBackward":
      return mergeIntoPrevious(state, index);
    case "mergeForward":
      return mergeIntoPrevious(state, index + 1);
    case "paste": {
      // Baris tempelan adalah teks polos; teks di sekitarnya tetap berformat.
      const lines = action.lines.map(escapeInline);
      const { newKeys } = action;
      if (lines.length === 0 || isAtom(block.teks)) return state;
      const before = sliceInline(block.teks, 0, action.start);
      const after = sliceInline(block.teks, action.end);
      if (lines.length === 1) {
        const teks = before + lines[0] + after;
        return commit(state, splice(state.blocks, index, 1, { ...block, teks }), {
          key: block.key,
          offset: action.start + action.lines[0].length,
        });
      }
      const created = lines.slice(1).map((teks, i) => ({ key: newKeys[i], fromId: null, bab: block.bab, teks }));
      const last = created[created.length - 1];
      const focusOffset = action.lines.at(-1)!.length;
      last.teks += after;
      return commit(state, splice(state.blocks, index, 1, { ...block, teks: before + lines[0] }, ...created), {
        key: last.key,
        offset: focusOffset,
      });
    }
    case "remove": {
      if (state.blocks.length === 1) return state;
      const neighbour = state.blocks[index - 1] ?? state.blocks[index + 1];
      return commit(state, splice(state.blocks, index, 1), {
        key: neighbour.key,
        offset: index > 0 ? length(neighbour.teks) : 0,
      });
    }
  }
}
