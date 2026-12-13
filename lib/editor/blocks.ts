import { PLACEHOLDER } from "../docx/placeholder";

/** Satu paragraf di editor. `fromId` adalah paragraf versi dasar asalnya, null jika baru. */
export type Block = { key: string; fromId: string | null; bab: number; teks: string };

export type EditorState = {
  blocks: Block[];
  past: Block[][];
  future: Block[][];
  /** Ketikan di paragraf yang sama dalam jeda singkat digabung jadi satu langkah urung. */
  typing: { key: string; since: number } | null;
  /** Posisi kursor yang harus dipasang setelah render berikutnya. */
  focus: { key: string; offset: number } | null;
};

export type EditorAction =
  | { type: "edit"; key: string; teks: string; now: number }
  | { type: "split"; key: string; start: number; end: number; newKey: string }
  | { type: "mergeBackward"; key: string }
  | { type: "mergeForward"; key: string }
  | { type: "paste"; key: string; start: number; end: number; lines: string[]; newKeys: string[] }
  | { type: "remove"; key: string }
  | { type: "addChapter"; newKey: string }
  | { type: "replace"; blocks: Block[] }
  | { type: "undo" }
  | { type: "redo" };

const HISTORY_LIMIT = 100;
const TYPING_GROUP_MS = 1500;
const placeholders = new Set<string>(Object.values(PLACEHOLDER));

export function isPlaceholder(teks: string) {
  return placeholders.has(teks);
}

/**
 * Subjudul bernomor seperti "1.1 Latar Belakang" atau "A. Rumusan Masalah". Hanya
 * untuk tampilan: teksnya tetap paragraf biasa. Kalimat berakhiran tanda baca dan
 * daftar "1." tidak dihitung, karena itu isi paragraf.
 */
export function isSubheading(teks: string) {
  const trimmed = teks.trim();
  return (
    /^(\d+(\.\d+)+\.?|[A-Z]\.)\s+\S/.test(trimmed) &&
    !/[.,:;?!]$/.test(trimmed) &&
    trimmed.split(/\s+/).length <= 12
  );
}

export function initialEditorState(blocks: Block[]): EditorState {
  return { blocks, past: [], future: [], typing: null, focus: null };
}

function commit(state: EditorState, blocks: Block[], focus: EditorState["focus"]): EditorState {
  return { blocks, past: [...state.past, state.blocks].slice(-HISTORY_LIMIT), future: [], typing: null, focus };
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
  if (!prev || !cur || prev.bab !== cur.bab || isPlaceholder(prev.teks) || isPlaceholder(cur.teks)) {
    return state;
  }
  if (prev.teks === "") {
    return commit(state, splice(state.blocks, index - 1, 1), { key: cur.key, offset: 0 });
  }
  const teks = join(prev.teks, cur.teks);
  // Paragraf hasil gabungan tetap memakai asal paragraf atas, supaya komentarnya ikut.
  const merged = { ...prev, fromId: prev.fromId ?? cur.fromId, teks };
  return commit(state, splice(state.blocks, index - 1, 2, merged), {
    key: prev.key,
    offset: teks.length - cur.teks.length,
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
    const block = { key: action.newKey, fromId: null, bab, teks: "" };
    return commit(state, [...state.blocks, block], { key: block.key, offset: 0 });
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
    case "split": {
      const fresh = { key: action.newKey, fromId: null, bab: block.bab, teks: "" };
      // Enter di awal paragraf mendorong paragrafnya ke bawah; asal paragraf tidak berpindah.
      if (action.start === 0 && action.end === 0 && block.teks !== "") {
        return commit(state, splice(state.blocks, index, 0, fresh), { key: block.key, offset: 0 });
      }
      const before = { ...block, teks: block.teks.slice(0, action.start).trimEnd() };
      const after = { ...fresh, teks: block.teks.slice(action.end).trimStart() };
      return commit(state, splice(state.blocks, index, 1, before, after), { key: after.key, offset: 0 });
    }
    case "mergeBackward":
      return mergeIntoPrevious(state, index);
    case "mergeForward":
      return mergeIntoPrevious(state, index + 1);
    case "paste": {
      const { lines, newKeys } = action;
      if (lines.length === 0) return state;
      const before = block.teks.slice(0, action.start);
      const after = block.teks.slice(action.end);
      if (lines.length === 1) {
        const teks = before + lines[0] + after;
        return commit(state, splice(state.blocks, index, 1, { ...block, teks }), {
          key: block.key,
          offset: before.length + lines[0].length,
        });
      }
      const created = lines.slice(1).map((teks, i) => ({ key: newKeys[i], fromId: null, bab: block.bab, teks }));
      const last = created[created.length - 1];
      const focusOffset = last.teks.length;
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
        offset: index > 0 ? neighbour.teks.length : 0,
      });
    }
  }
}
