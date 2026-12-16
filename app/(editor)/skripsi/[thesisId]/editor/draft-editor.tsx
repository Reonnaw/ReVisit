"use client";

import { cn } from "cn";
import {
  ArrowDownAZ,
  Bold,
  ChevronDown,
  Download,
  Italic,
  ListTree,
  MessageSquare,
  Plus,
  Redo2,
  Subscript,
  Superscript,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import {
  type Dispatch,
  memo,
  useActionState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { LogoMark } from "@/components/brand";
import { ChangeList } from "@/components/change-list";
import { KomaEditor } from "@/components/koma/koma-halaman";
import { MarginCommentCount, PaperSheet, paragraphClass } from "@/components/paper-sheet";
import { gambarUrl } from "@/components/skripsi-objek";
import { CommentLeader } from "@/components/comment-leader";
import { CommentPin, REVISION_TONE, StatusBadge } from "@/components/status-badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CoverInfo } from "@/lib/docx/export";
import { DOCX_MIME } from "@/lib/docx/limits";
import {
  BAGIAN,
  type Block,
  type EditorAction,
  editorReducer,
  initialEditorState,
  prepareBlocks,
  pustakaKey,
} from "@/lib/editor/blocks";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { babHeading, babLabel } from "@/lib/labels";
import { buildChangeRows } from "@/lib/matching/changes";
import {
  blockKinds,
  type Kind,
  type Objek,
  objekTeks,
  parseObjek,
  plainText,
  restyle,
  type Style,
  subheadingLevel,
  toSheets,
} from "@/lib/skripsi/format";
import { saveDraft } from "./actions";
import { ObjekEditor } from "./objek-editor";
import { type Caret, caretInScript, caretOffsets, placeCaret, RichField, rangeAt, toggleScript } from "./rich-field";
import { SitasiMenu } from "./sitasi";

type Item = {
  id: string;
  nomor: number;
  kutipan: string;
  komentar: string;
  status: RevisionStatus;
  catatanDosen: string | null;
};
type BaseParagraph = { id: string; bab: number; teks: string; items: Item[] };
type Props = { thesisId: string; cover: CoverInfo; baseNomor: number; paragraphs: BaseParagraph[] };
type StoredDraft = { baseNomor: number; blocks: Block[]; savedAt: number };
type BlockStatus = "same" | "modified" | "new";
type Payload = { bab: number; teks: string; fromId: string | null }[];

const NO_ITEMS: Item[] = [];
const subscribeNothing = () => () => {};
const newKey = () => crypto.randomUUID();

/** Teks seperti yang akan disimpan server. */
function clean(teks: string) {
  return teks.replace(/\s+/g, " ").trim();
}

/** Tabel, gambar, atau persamaan yang belum diisi apa pun tidak ikut disimpan, sama seperti paragraf kosong. */
function hasContent(teks: string) {
  const objek = parseObjek(teks);
  if (!objek) return !!clean(teks);
  switch (objek.jenis) {
    case "tabel":
      return !!plainText(objek.judul).trim() || objek.baris.flat().some((cell) => cell.trim());
    case "gambar":
      return !!objek.src || !!plainText(objek.judul).trim();
    case "persamaan":
      return !!plainText(objek.rumus).trim();
  }
}

const NEW_OBJEK: Record<Objek["jenis"], Objek> = {
  tabel: { jenis: "tabel", judul: "", baris: [["", "", ""], ["", "", ""], ["", "", ""]] },
  gambar: { jenis: "gambar", judul: "", src: "", lebar: 0, tinggi: 0 },
  persamaan: { jenis: "persamaan", rumus: "" },
};
const OBJEK_LABEL: Record<Objek["jenis"], string> = { tabel: "Tabel", gambar: "Gambar", persamaan: "Persamaan" };
const FORMATS = [
  { command: "bold", label: "Tebal (Ctrl+B)", Icon: Bold },
  { command: "italic", label: "Miring, untuk istilah asing (Ctrl+I)", Icon: Italic },
  { command: "superscript", label: "Superskrip, mis. m² (Ctrl+Shift+=)", Icon: Superscript },
  { command: "subscript", label: "Subskrip, mis. H₂O (Ctrl+=)", Icon: Subscript },
] as const;
type FormatCommand = (typeof FORMATS)[number]["command"];

function sameContent(a: Block[], b: Block[]) {
  return (
    a.length === b.length &&
    a.every(
      (block, i) =>
        block.teks === b[i].teks && block.bab === b[i].bab && block.fromId === b[i].fromId && !!block.judul === !!b[i].judul,
    )
  );
}

function readStoredDraft(key: string): StoredDraft | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "null") as StoredDraft | null;
    if (!stored || !Array.isArray(stored.blocks) || stored.blocks.length === 0) return null;
    return { ...stored, blocks: prepareBlocks(stored.blocks, newKey) };
  } catch {
    return null;
  }
}

const jamFormat = new Intl.DateTimeFormat("id-ID", { timeStyle: "short" });

/** Kerangka umum skripsi untuk draf pertama; judul dan subjudulnya bisa diubah sesuai pedoman kampus. */
const KERANGKA: Record<number, string[]> = {
  1: ["PENDAHULUAN", "1.1 Latar Belakang", "1.2 Rumusan Masalah", "1.3 Tujuan Penelitian", "1.4 Manfaat Penelitian"],
  2: ["TINJAUAN PUSTAKA", "2.1 Landasan Teori", "2.2 Penelitian Terdahulu", "2.3 Kerangka Berpikir"],
  3: ["METODE PENELITIAN", "3.1 Desain Penelitian", "3.2 Populasi dan Sampel", "3.3 Teknik Pengumpulan Data", "3.4 Teknik Analisis Data"],
};

function kerangkaBlocks(): Block[] {
  const rows = [
    ...Object.entries(KERANGKA).flatMap(([bab, [judul, ...subjudul]]) =>
      [judul, ...subjudul.flatMap((teks) => [teks, ""])].map((teks) => ({ bab: Number(bab), teks })),
    ),
    { bab: 0, teks: "DAFTAR PUSTAKA" },
    { bab: 0, teks: "" },
  ];
  return prepareBlocks(rows.map((row) => ({ ...row, key: newKey(), fromId: null })), newKey);
}

const STYLE_LABEL: Record<Style, string> = {
  paragraf: "Teks isi",
  subjudul: "Subjudul (1.1)",
  subsubjudul: "Sub-subjudul (1.1.1)",
  daftar: "Daftar bernomor",
  judulBagian: "Judul bagian",
};
// Gaya yang ditentukan letaknya, bukan dipilih dari menu.
const FIXED_LABEL: Partial<Record<Kind, string>> = {
  judulBab: "Judul bab",
  pustaka: "Entri pustaka",
  sisipan: "Sisipan dari Word",
  tabel: "Tabel",
  gambar: "Gambar",
  persamaan: "Persamaan",
  sumber: "Sumber tabel/gambar",
};
const KIND_LABEL: Record<Kind, string> = {
  paragraf: "paragraf",
  subjudul: "subjudul",
  daftar: "butir daftar",
  pustaka: "entri pustaka",
  judulBab: "judul bab",
  judulBagian: "judul bagian",
  sisipan: "sisipan",
  tabel: "tabel",
  gambar: "gambar",
  persamaan: "persamaan",
  sumber: "sumber",
};

const toolbarSelect =
  "h-8 rounded-md border bg-background px-2 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60";
const menuItem =
  "flex cursor-pointer items-center justify-between gap-6 rounded-md px-2 py-1.5 outline-none select-none data-highlighted:bg-muted";

// Draf disimpan di browser, jadi editor baru dirender setelah halaman tiba di browser.
export function DraftEditor(props: Props) {
  const isClient = useSyncExternalStore(subscribeNothing, () => true, () => false);
  if (!isClient) return <p className="p-6 text-muted-foreground">Menyiapkan editor...</p>;
  return <Editor {...props} />;
}

function Editor({ thesisId, cover, baseNomor, paragraphs }: Props) {
  const router = useRouter();
  const storageKey = `revisit:draf:${thesisId}`;
  const baseBlocks = useMemo<Block[]>(
    () =>
      prepareBlocks(
        paragraphs.length > 0
          ? paragraphs.map(({ id, bab, teks }) => ({ key: id, fromId: id, bab, teks }))
          : [{ key: "awal", fromId: null, bab: 1, teks: "" }],
        newKey,
      ),
    [paragraphs],
  );
  const baseById = useMemo(() => new Map(paragraphs.map((paragraph) => [paragraph.id, paragraph])), [paragraphs]);

  const [stored] = useState(() => readStoredDraft(storageKey));
  const [notice, setNotice] = useState<"restored" | "stale" | null>(() => {
    if (!stored || sameContent(stored.blocks, baseBlocks)) return null;
    return stored.baseNomor === baseNomor ? "restored" : "stale";
  });
  const [state, dispatch] = useReducer(editorReducer, null, () =>
    initialEditorState(notice === "restored" && stored ? stored.blocks : baseBlocks),
  );
  const [autosave, setAutosave] = useState<number | "gagal" | null>(notice === "restored" && stored ? stored.savedAt : null);
  const [mode, setMode] = useState<"tulis" | "pratinjau">("tulis");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [panels, setPanels] = useState({ kerangka: true, komentar: true });
  const [exporting, setExporting] = useState<"siap" | "proses" | "gagal">("siap");
  // Aksi dari menu Sisipkan dijalankan setelah menu tertutup, karena menu yang masih
  // terbuka menahan fokus dan kursor tidak bisa pindah ke paragraf baru.
  const menuAction = useRef<(() => void) | null>(null);

  // Disimpan ke browser setiap jeda mengetik. Draf lama dari versi sebelumnya
  // tidak ditimpa sebelum mahasiswa memilih melanjutkan atau membuangnya.
  useEffect(() => {
    if (notice === "stale") return;
    const timer = setTimeout(() => {
      try {
        if (sameContent(state.blocks, baseBlocks)) {
          localStorage.removeItem(storageKey);
          setAutosave(null);
        } else {
          const savedAt = Date.now();
          localStorage.setItem(storageKey, JSON.stringify({ baseNomor, blocks: state.blocks, savedAt }));
          setAutosave(savedAt);
        }
      } catch {
        setAutosave("gagal");
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [state.blocks, baseBlocks, baseNomor, storageKey, notice]);

  const fields = useRef(new Map<string, HTMLElement>());
  const register = useCallback((key: string, element: HTMLElement | null) => {
    if (element) fields.current.set(key, element);
    else fields.current.delete(key);
  }, []);
  useLayoutEffect(() => {
    if (!state.focus) return;
    const element = fields.current.get(state.focus.key);
    if (!element) return;
    element.focus();
    placeCaret(element, state.focus.offset);
  }, [state.focus]);

  // Tombol format menyala sesuai huruf di posisi kursor. Seleksi terakhir disimpan, supaya tombol
  // yang dipakai lewat keyboard tetap memformat teks yang tadi diblok.
  const [formats, setFormats] = useState<Record<FormatCommand, boolean> | null>(null);
  const lastRange = useRef<Range | null>(null);
  useEffect(() => {
    function onSelectionChange() {
      const selection = document.getSelection();
      const node = selection?.rangeCount ? selection.getRangeAt(0).startContainer : null;
      const field = (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>("[data-editor] [contenteditable]");
      if (!field || !selection) {
        if (document.activeElement?.closest("[data-format-tools]")) return;
        setFormats(null);
        return;
      }
      lastRange.current = selection.getRangeAt(0).cloneRange();
      setFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        superscript: caretInScript("superscript"),
        subscript: caretInScript("subscript"),
      });
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, []);

  /** Kembali ke bidang dan seleksi terakhir sebelum tombol toolbar atau menu dipakai. */
  function restoreSelection() {
    const range = lastRange.current;
    const field = range && (range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement)?.closest<HTMLElement>("[contenteditable]");
    if (!range || !field?.isConnected) return null;
    if (document.activeElement !== field) {
      field.focus();
      const selection = document.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    return field;
  }

  function format(command: FormatCommand) {
    const field = restoreSelection();
    if (!field) return;
    if (command === "subscript" || command === "superscript") toggleScript(field, command);
    else document.execCommand(command);
  }

  function insertCitation(text: string) {
    const field = restoreSelection();
    if (!field) return;
    const start = caretOffsets(field)?.start ?? 0;
    const previous = field.textContent?.[start - 1];
    document.execCommand("insertText", false, previous && !/[\s(]/.test(previous) ? ` ${text}` : text);
  }


  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        setMode("pratinjau");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sheets = useMemo(() => toSheets(state.blocks), [state.blocks]);
  const kinds = useMemo(() => blockKinds(state.blocks), [state.blocks]);
  const indexByKey = useMemo(() => new Map(state.blocks.map((block, i) => [block.key, i])), [state.blocks]);
  const blockByFromId = useMemo(
    () => new Map(state.blocks.flatMap((block) => (block.fromId && hasContent(block.teks) ? [[block.fromId, block]] : []))),
    [state.blocks],
  );
  const changes = useMemo(() => {
    let modified = 0;
    let added = 0;
    for (const block of state.blocks) {
      if (!hasContent(block.teks)) continue;
      const base = block.fromId ? baseById.get(block.fromId) : undefined;
      if (!base) added++;
      else if (clean(block.teks) !== base.teks || block.bab !== base.bab) modified++;
    }
    const deleted = paragraphs.filter(({ id }) => !blockByFromId.has(id));
    return { modified, added, deleted, total: modified + added + deleted.length };
  }, [state.blocks, baseById, blockByFromId, paragraphs]);
  const payload = useMemo<Payload>(
    () => state.blocks.filter(({ teks }) => hasContent(teks)).map(({ bab, teks, fromId }) => ({ bab, teks: clean(teks), fromId })),
    [state.blocks],
  );
  const wordCount = useMemo(
    () =>
      state.blocks.reduce(
        (sum, { teks }, i) =>
          sum + (["sisipan", "tabel", "gambar", "persamaan"].includes(kinds[i]) ? 0 : clean(plainText(teks)).split(" ").filter(Boolean).length),
        0,
      ),
    [state.blocks, kinds],
  );
  const outline = useMemo(
    () =>
      sheets.flatMap(({ bab, title, items }) => [
        ...(title
          ? [{ key: title.key, level: 1, label: bab > 0 ? `${babHeading(bab)} ${plainText(title.teks)}`.trim() : plainText(title.teks) }]
          : []),
        ...items
          .filter(({ kind }) => kind === "subjudul")
          .map(({ block }) => ({ key: block.key, level: subheadingLevel(plainText(block.teks)), label: plainText(block.teks) })),
      ]),
    [sheets],
  );

  const activeIndex = activeKey ? (indexByKey.get(activeKey) ?? -1) : -1;
  const active = state.blocks[activeIndex];
  const activeKind = active ? kinds[activeIndex] : null;
  const currentOutline = outline.findLast(({ key }) => (indexByKey.get(key) ?? Infinity) <= activeIndex)?.key;

  function onEditorKeyDown(event: React.KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      dispatch({ type: "undo" });
    } else if ((key === "z" && event.shiftKey) || key === "y") {
      event.preventDefault();
      dispatch({ type: "redo" });
    }
  }

  function focusBlock(key: string) {
    const element = fields.current.get(key);
    if (!element) return;
    element.scrollIntoView({ block: "center" });
    element.focus({ preventScroll: true });
  }

  const [hover, setHover] = useState<{ item: Item; paragraphId: string } | null>(null);
  const leaderTarget = useCallback(() => {
    const block = hover && blockByFromId.get(hover.paragraphId);
    const field = block && fields.current.get(block.key);
    if (!hover || !field) return null;
    const start = field.textContent?.indexOf(hover.item.kutipan) ?? -1;
    return start >= 0 ? rangeAt(field, start, start + hover.item.kutipan.length) : field;
  }, [hover, blockByFromId]);

  function importPustaka(entries: string[]) {
    const seen = new Set(state.blocks.filter((_, i) => kinds[i] === "pustaka").map(({ teks }) => pustakaKey(teks)));
    const fresh = entries.filter((teks) => !seen.has(pustakaKey(teks)) && seen.add(pustakaKey(teks)));
    if (fresh.length > 0) dispatch({ type: "addPustaka", entries: fresh, newKeys: [newKey(), ...fresh.map(newKey)] });
    return fresh.length;
  }

  /** Membuka paragraf yang dikomentari dan memblok kutipannya, jika teksnya masih ada. */
  function jumpTo(paragraphId: string, kutipan: string) {
    const block = blockByFromId.get(paragraphId);
    if (!block) return;
    focusBlock(block.key);
    const element = fields.current.get(block.key);
    const start = element?.textContent?.indexOf(kutipan) ?? -1;
    if (element && start >= 0) placeCaret(element, start, start + kutipan.length);
  }

  function applyStyle(style: Style) {
    if (!active) return;
    dispatch({ type: "set", key: active.key, teks: restyle(state.blocks, activeIndex, style), judul: style === "judulBagian" });
  }

  function insertObjek(jenis: Objek["jenis"]) {
    // Masuk di bawah paragraf yang sedang ditulis, atau di akhir bab terakhir.
    const anchor = active ?? state.blocks.findLast((block) => block.bab > 0) ?? state.blocks.at(-1);
    const key = newKey();
    const block = { key, fromId: null, bab: anchor?.bab ?? 1, teks: objekTeks(NEW_OBJEK[jenis]) };
    dispatch({ type: "insert", after: anchor?.key ?? null, blocks: [block], focus: { key, offset: 0 } });
  }

  /** Mengurutkan entri daftar pustaka menurut abjad, seperti yang diminta pedoman. */
  function sortPustaka() {
    if (activeKind !== "pustaka") return;
    let from = activeIndex;
    while (kinds[from - 1] === "pustaka") from--;
    let to = activeIndex;
    while (kinds[to + 1] === "pustaka") to++;
    const sorted = state.blocks
      .slice(from, to + 1)
      .sort((a, b) => plainText(a.teks).localeCompare(plainText(b.teks), "id", { sensitivity: "base" }));
    dispatch({ type: "replace", blocks: [...state.blocks.slice(0, from), ...sorted, ...state.blocks.slice(to + 1)] });
  }

  function openSection(judul: string, position: "awal" | "akhir") {
    const existing = state.blocks.find((block) => block.judul && block.bab === 0 && clean(plainText(block.teks)) === judul);
    if (existing) focusBlock(existing.key);
    else dispatch({ type: "addSection", judul, position, newKeys: [newKey(), newKey()] });
  }

  // Unduhan dari editor memakai isi yang sedang ditulis, belum perlu disimpan sebagai versi.
  async function download() {
    setExporting("proses");
    try {
      const { buildDraftDocx } = await import("@/lib/docx/export");
      const bytes = await buildDraftDocx(payload, cover, async (src) => {
        const response = await fetch(gambarUrl(thesisId, src)).catch(() => null);
        return response?.ok ? new Uint8Array(await response.arrayBuffer()) : null;
      });
      const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: DOCX_MIME }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `Skripsi - ${cover.nama}.docx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExporting("siap");
    } catch {
      setExporting("gagal");
    }
  }

  function continueStale() {
    if (!stored) return;
    // Asal paragraf dari versi lama tidak berlaku lagi; server memasangkannya ulang dari kemiripan teks.
    dispatch({
      type: "replace",
      blocks: stored.blocks.map((block) => ({ ...block, fromId: block.fromId && baseById.has(block.fromId) ? block.fromId : null })),
    });
    setNotice(null);
  }

  function discardStored() {
    localStorage.removeItem(storageKey);
    if (notice === "restored") dispatch({ type: "replace", blocks: baseBlocks });
    setNotice(null);
  }

  const autosaveText =
    autosave === "gagal"
      ? "Draf tidak bisa disimpan di browser ini"
      : autosave
        ? `Tersimpan di browser ini pukul ${jamFormat.format(autosave)}`
        : "Belum ada perubahan";
  const maxBab = Math.max(0, ...state.blocks.map(({ bab }) => bab));
  const commentCount = paragraphs.reduce((sum, { items }) => sum + items.length, 0);
  const isEmpty = state.blocks.every(({ teks }) => !hasContent(teks));

  function row(block: Block, kind: Kind, label: string | null, position: number) {
    const base = block.fromId ? baseById.get(block.fromId) : undefined;
    // Paragraf kosong tidak ikut disimpan, jadi tidak ditandai.
    const status: BlockStatus = !hasContent(block.teks) ? "same" : !base ? "new" : clean(block.teks) !== base.teks ? "modified" : "same";
    return (
      <BlockRow
        key={block.key}
        thesisId={thesisId}
        block={block}
        kind={kind}
        label={label}
        position={position}
        status={status}
        items={base?.items ?? NO_ITEMS}
        dispatch={dispatch}
        register={register}
        onActive={setActiveKey}
      />
    );
  }

  return (
    <div className="flex h-dvh flex-col bg-muted">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-card px-3 py-2 sm:px-4">
        <Link
          href={`/skripsi/${thesisId}`}
          aria-label="Kembali ke detail skripsi"
          className="rounded-md p-0.5 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <LogoMark className="size-8 text-primary" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-draft text-lg leading-tight font-semibold">{cover.judul}</h1>
          <p className="truncate text-xs text-muted-foreground" aria-live="polite">
            {baseNomor > 0 ? `Menyunting versi ${baseNomor}` : "Draf pertama"} · {autosaveText}
          </p>
        </div>
        <ThemeToggle />
        <Button
          type="button"
          variant="outline"
          onClick={download}
          disabled={payload.length === 0 || exporting === "proses"}
          aria-label="Unduh .docx berformat skripsi"
        >
          <Download aria-hidden />
          <span className="hidden sm:inline">{exporting === "proses" ? "Menyiapkan..." : "Unduh .docx"}</span>
        </Button>
        {mode === "tulis" ? (
          <Button type="button" onClick={() => setMode("pratinjau")}>
            Simpan versi {baseNomor + 1}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={() => setMode("tulis")}>
            Kembali menulis
          </Button>
        )}
      </header>

      {mode === "tulis" && (
        <div role="group" aria-label="Alat penyuntingan" className="flex flex-wrap items-center gap-1 border-b bg-card px-2 py-1 sm:px-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Urungkan (Ctrl+Z)"
            disabled={state.past.length === 0}
            onClick={() => dispatch({ type: "undo" })}
          >
            <Undo2 aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Ulangi (Ctrl+Shift+Z)"
            disabled={state.future.length === 0}
            onClick={() => dispatch({ type: "redo" })}
          >
            <Redo2 aria-hidden />
          </Button>
          <span aria-hidden className="mx-1 h-5 w-px bg-border" />
          <select
            aria-label="Gaya paragraf"
            className={toolbarSelect}
            disabled={!activeKind || activeKind in FIXED_LABEL}
            value={
              !active || !activeKind
                ? ""
                : activeKind === "subjudul" && subheadingLevel(plainText(active.teks)) >= 3
                  ? "subsubjudul"
                  : activeKind
            }
            onChange={(event) => applyStyle(event.target.value as Style)}
          >
            {!activeKind && <option value="">Gaya paragraf</option>}
            {activeKind && activeKind in FIXED_LABEL && <option value={activeKind}>{FIXED_LABEL[activeKind]}</option>}
            {(Object.keys(STYLE_LABEL) as Style[]).map((style) => (
              <option
                key={style}
                value={style}
                disabled={style === "judulBagian" ? active?.bab !== 0 : style.startsWith("sub") && active?.bab === 0}
              >
                {STYLE_LABEL[style]}
              </option>
            ))}
          </select>
          <div data-format-tools role="group" aria-label="Format huruf" className="flex items-center gap-0.5">
            {FORMATS.map(({ command, label, Icon }) => (
              <Button
                key={command}
                type="button"
                variant="ghost"
                size="icon"
                aria-label={label}
                title={label}
                aria-pressed={formats?.[command] ?? false}
                disabled={!formats}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => format(command)}
                className="aria-pressed:bg-selected aria-pressed:text-accent-foreground"
              >
                <Icon aria-hidden />
              </Button>
            ))}
          </div>
          {activeKind === "pustaka" && (
            <Button type="button" variant="ghost" onClick={sortPustaka} title="Urutkan entri daftar pustaka menurut abjad">
              <ArrowDownAZ aria-hidden />
              Urutkan A-Z
            </Button>
          )}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button type="button" variant="ghost">
                <Plus aria-hidden />
                Sisipkan
                <ChevronDown aria-hidden />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="start"
                sideOffset={4}
                onCloseAutoFocus={(event) => {
                  const run = menuAction.current;
                  menuAction.current = null;
                  if (!run) return;
                  event.preventDefault();
                  run();
                }}
                className="z-50 min-w-60 rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-md"
              >
                <DropdownMenu.Label className="px-2 py-1 text-xs text-muted-foreground">Di bawah kursor</DropdownMenu.Label>
                {(Object.keys(OBJEK_LABEL) as Objek["jenis"][]).map((jenis) => (
                  <DropdownMenu.Item key={jenis} className={menuItem} onSelect={() => (menuAction.current = () => insertObjek(jenis))}>
                    {OBJEK_LABEL[jenis]}
                    <span className="text-xs text-muted-foreground">
                      {jenis === "persamaan" ? "bernomor (2.1)" : `judul ${jenis === "tabel" ? "di atas" : "di bawah"}`}
                    </span>
                  </DropdownMenu.Item>
                ))}
                <DropdownMenu.Separator className="my-1 h-px bg-border" />
                <DropdownMenu.Item
                  className={menuItem}
                  onSelect={() => (menuAction.current = () => dispatch({ type: "addChapter", newKeys: [newKey(), newKey()] }))}
                >
                  Bab baru <span className="text-xs text-muted-foreground">{babHeading(maxBab + 1)}</span>
                </DropdownMenu.Item>
                {(["awal", "akhir"] as const).map((position) => (
                  <DropdownMenu.Group key={position}>
                    <DropdownMenu.Separator className="my-1 h-px bg-border" />
                    <DropdownMenu.Label className="px-2 py-1 text-xs text-muted-foreground">
                      {position === "awal" ? "Sebelum BAB I" : "Setelah bab terakhir"}
                    </DropdownMenu.Label>
                    {BAGIAN[position].map((judul) => (
                      <DropdownMenu.Item key={judul} className={menuItem} onSelect={() => (menuAction.current = () => openSection(judul, position))}>
                        {judul}
                        {state.blocks.some((block) => block.judul && block.bab === 0 && clean(plainText(block.teks)) === judul) && (
                          <span className="text-xs text-muted-foreground">sudah ada</span>
                        )}
                      </DropdownMenu.Item>
                    ))}
                  </DropdownMenu.Group>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          <SitasiMenu
            blocks={state.blocks}
            kinds={kinds}
            canInsert={!!formats}
            onInsert={insertCitation}
            onImport={importPustaka}
            onJump={focusBlock}
          />
          <div className="ml-auto flex gap-1">
            <Button
              type="button"
              variant="ghost"
              className="hidden aria-pressed:bg-selected aria-pressed:text-accent-foreground lg:inline-flex"
              aria-pressed={panels.kerangka}
              onClick={() => setPanels((current) => ({ ...current, kerangka: !current.kerangka }))}
            >
              <ListTree aria-hidden />
              Kerangka
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="hidden aria-pressed:bg-selected aria-pressed:text-accent-foreground xl:inline-flex"
              aria-pressed={panels.komentar}
              onClick={() => setPanels((current) => ({ ...current, komentar: !current.komentar }))}
            >
              <MessageSquare aria-hidden />
              Komentar <span className="tabular-nums">({commentCount})</span>
            </Button>
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {mode === "tulis" && panels.kerangka && <Outline entries={outline} current={currentOutline} onJump={focusBlock} />}

        <main data-editor onKeyDown={onEditorKeyDown} className="min-w-0 flex-1 overflow-y-auto px-3 py-6 sm:px-6">
          <div className="mx-auto grid max-w-[21cm] gap-3 empty:hidden">
            {notice && (
              <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg bg-warning-background px-4 py-3 text-sm">
                <p className="mr-auto">
                  {notice === "restored"
                    ? `Melanjutkan draf yang belum disimpan dari ${jamFormat.format(stored?.savedAt ?? 0)}.`
                    : `Ada draf yang belum disimpan dari versi ${stored?.baseNomor}, padahal sekarang sudah ada versi ${baseNomor}. Melanjutkannya akan menimpa isi versi ${baseNomor}.`}
                </p>
                {notice === "stale" && (
                  <Button type="button" variant="outline" onClick={continueStale}>
                    Lanjutkan draf lama
                  </Button>
                )}
                <Button type="button" variant="ghost" onClick={discardStored}>
                  {notice === "restored" ? `Buang dan mulai dari versi ${baseNomor}` : "Buang draf lama"}
                </Button>
              </div>
            )}
            {exporting === "gagal" && (
              <p role="alert" className="rounded-lg bg-warning-background px-4 py-3 text-sm">
                File Word gagal disusun. Coba unduh lagi.
              </p>
            )}
            {mode === "tulis" && baseNomor === 0 && isEmpty && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
                <p className="mr-auto">
                  Belum tahu mulai dari mana? Pakai kerangka umum BAB I sampai BAB III dan DAFTAR PUSTAKA, lalu sesuaikan dengan
                  pedoman kampusmu.
                </p>
                <Button type="button" variant="outline" onClick={() => dispatch({ type: "replace", blocks: kerangkaBlocks() })}>
                  Pakai kerangka skripsi
                </Button>
              </div>
            )}
          </div>

          {mode === "tulis" ? (
            <div className="mt-3">
              {sheets.map(({ bab, title, items }) => (
                <PaperSheet
                  key={(title ?? items[0].block).key}
                  bab={bab}
                  title={title && row(title, bab > 0 ? "judulBab" : "judulBagian", null, 0)}
                >
                  {items.map(({ block, kind, label }, i) => row(block, kind, label, i + 1))}
                </PaperSheet>
              ))}
              <div className="mx-auto max-w-[21cm] pb-10">
                <Button type="button" variant="outline" onClick={() => dispatch({ type: "addChapter", newKeys: [newKey(), newKey()] })}>
                  <Plus aria-hidden />
                  Tambah {babHeading(maxBab + 1)}
                </Button>
                <details className="mt-6 rounded-lg border bg-card px-4 py-3 text-sm">
                  <summary className="font-medium">Format otomatis dan pintasan</summary>
                  <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-muted-foreground sm:grid-cols-2">
                    <div><dt className="inline font-medium text-foreground">1.1 Judul</dt> <dd className="inline">subjudul tebal, masuk daftar isi</dd></div>
                    <div><dt className="inline font-medium text-foreground">1. atau a.</dt> <dd className="inline">butir daftar dengan inden gantung</dd></div>
                    <div><dt className="inline font-medium text-foreground">Setelah DAFTAR PUSTAKA</dt> <dd className="inline">entri pustaka menjorok</dd></div>
                    <div><dt className="inline font-medium text-foreground">Enter</dt> <dd className="inline">paragraf baru</dd></div>
                    <div><dt className="inline font-medium text-foreground">Backspace di awal</dt> <dd className="inline">gabung ke paragraf atas</dd></div>
                    <div><dt className="inline font-medium text-foreground">Ctrl+Z / Ctrl+Shift+Z</dt> <dd className="inline">urungkan / ulangi</dd></div>
                    <div><dt className="inline font-medium text-foreground">Ctrl+I / Ctrl+B</dt> <dd className="inline">miring (istilah asing) / tebal</dd></div>
                    <div><dt className="inline font-medium text-foreground">Ctrl+Shift+= / Ctrl+=</dt> <dd className="inline">superskrip m² / subskrip H₂O</dd></div>
                    <div><dt className="inline font-medium text-foreground">Sisipkan, Tabel</dt> <dd className="inline">tempel dari Excel ke sel untuk mengisi sekaligus</dd></div>
                    <div><dt className="inline font-medium text-foreground">Sumber: ...</dt> <dd className="inline">di bawah tabel/gambar menjadi keterangan sumber</dd></div>
                    <div><dt className="inline font-medium text-foreground">Ctrl+S</dt> <dd className="inline">tinjau lalu simpan versi</dd></div>
                    <div className="flex items-center gap-2"><span aria-hidden className="h-4 w-1 rounded-full bg-brand" /> <span>garis penuh: paragraf diubah</span></div>
                    <div className="flex items-center gap-2"><span aria-hidden className="h-4 border-l-4 border-dotted border-status-diterima" /> <span>garis titik: paragraf baru</span></div>
                  </dl>
                </details>
              </div>
            </div>
          ) : (
            <Preview
              thesisId={thesisId}
              baseNomor={baseNomor}
              paragraphs={paragraphs}
              payload={payload}
              changes={changes}
              onBack={() => setMode("tulis")}
              onSaved={(nomor) => {
                localStorage.removeItem(storageKey);
                router.push(`/skripsi/${thesisId}/versi/${nomor}`);
              }}
            />
          )}
        </main>

        {mode === "tulis" && panels.komentar && (
          <aside
            data-leader-clip
            aria-labelledby="komentar-heading"
            className="hidden w-72 shrink-0 overflow-y-auto border-l bg-card/70 px-3 py-4 xl:block"
          >
            <h2 id="komentar-heading" className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Komentar pembimbing
            </h2>
            <CommentIndex paragraphs={paragraphs} blockByFromId={blockByFromId} onJump={jumpTo} onHover={setHover} />
            {hover && <CommentLeader id={hover.item.id} status={hover.item.status} target={leaderTarget} />}
          </aside>
        )}
      </div>

      <footer className="flex flex-wrap items-center gap-x-4 border-t bg-card px-3 py-1 text-xs text-muted-foreground sm:px-4">
        <KomaEditor />
        {active && <span>{babLabel(active.bab)}</span>}
        <span className="tabular-nums">{wordCount.toLocaleString("id-ID")} kata</span>
        {baseNomor > 0 && <span className="tabular-nums">{changes.total} perubahan dari versi {baseNomor}</span>}
        <span className="ml-auto hidden md:inline">A4 · Times New Roman 12 · spasi 1,5 · margin kiri-atas 4 cm, kanan-bawah 3 cm</span>
      </footer>
    </div>
  );
}

function Outline({
  entries,
  current,
  onJump,
}: {
  entries: { key: string; level: number; label: string }[];
  current: string | undefined;
  onJump: (key: string) => void;
}) {
  return (
    <nav aria-label="Kerangka naskah" className="hidden w-60 shrink-0 overflow-y-auto border-r bg-card/70 px-3 py-4 lg:block">
      <h2 className="px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Kerangka</h2>
      {entries.length === 0 ? (
        <p className="mt-2 px-2 text-sm text-muted-foreground">Judul bab dan subjudul bernomor seperti 1.1 muncul di sini.</p>
      ) : (
        <ol className="mt-2 grid gap-0.5 text-sm">
          {entries.map(({ key, level, label }) => (
            <li key={key} className="min-w-0">
              <button
                type="button"
                title={label}
                onClick={() => onJump(key)}
                aria-current={key === current ? "location" : undefined}
                className={cn(
                  "w-full truncate rounded-md px-2 py-1 text-left hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  level === 1 ? "mt-2 font-semibold first:mt-0" : level === 2 ? "pl-5" : "pl-8 text-muted-foreground",
                  key === current && "bg-selected text-accent-foreground",
                )}
              >
                {label || <span className="text-muted-foreground italic">Judul belum diisi</span>}
              </button>
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}

const BlockRow = memo(function BlockRow({
  thesisId,
  block,
  kind,
  label,
  position,
  status,
  items,
  dispatch,
  register,
  onActive,
}: {
  thesisId: string;
  block: Block;
  kind: Kind;
  label: string | null;
  position: number;
  status: BlockStatus;
  items: Item[];
  dispatch: Dispatch<EditorAction>;
  register: (key: string, element: HTMLElement | null) => void;
  onActive: (key: string) => void;
}) {
  const { key, teks, bab } = block;
  const isTitle = kind === "judulBab" || kind === "judulBagian";
  const fieldRef = useCallback((element: HTMLElement | null) => register(key, element), [register, key]);
  const onChange = useCallback((value: string) => dispatch({ type: "edit", key, teks: value, now: Date.now() }), [dispatch, key]);
  const onEnter = useCallback(
    ({ start, end }: Caret) => dispatch({ type: "split", key, start, end, newKey: newKey() }),
    [dispatch, key],
  );
  const onBackspaceAtStart = useCallback(() => dispatch({ type: "mergeBackward", key }), [dispatch, key]);
  const onDeleteAtEnd = useCallback(() => dispatch({ type: "mergeForward", key }), [dispatch, key]);
  const onPasteLines = useCallback(
    (lines: string[], { start, end }: Caret) => {
      if (isTitle) lines[0] = lines[0].toLocaleUpperCase("id");
      dispatch({ type: "paste", key, start, end, lines, newKeys: lines.slice(1).map(newKey) });
    },
    [dispatch, key, isTitle],
  );

  if (kind === "sisipan") {
    const name = teks.slice(1, -1);
    const jenis = name === "Tabel" ? "tabel" : name === "Gambar" ? "gambar" : name === "Rumus" ? "persamaan" : null;
    return (
      <div className="my-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed bg-muted px-4 py-2 font-sans text-sm text-muted-foreground">
        <span>{name} dari file Word belum bisa ditampilkan di editor</span>
        <span className="flex gap-1">
          {jenis && (
            <Button type="button" variant="ghost" onClick={() => dispatch({ type: "set", key, teks: objekTeks(NEW_OBJEK[jenis]), judul: false })}>
              Buat ulang di sini
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={() => dispatch({ type: "remove", key })}>
            Hapus
          </Button>
        </span>
      </div>
    );
  }

  const objek = parseObjek(teks);
  const name = isTitle
    ? bab > 0
      ? `Judul ${babLabel(bab)}`
      : "Judul bagian"
    : `${babLabel(bab)}, ${label ?? `${KIND_LABEL[kind]} ${position}`}`;
  const description = [
    status === "modified" ? "diubah" : status === "new" ? "baru" : "",
    items.length > 0 ? `${items.length} komentar pembimbing` : "",
  ].filter(Boolean);

  return (
    <div className="relative" onFocusCapture={() => onActive(key)}>
      {status === "modified" && <span aria-hidden className="absolute top-1 bottom-1 -left-4 w-1 rounded-full bg-brand" />}
      {status === "new" && <span aria-hidden className="absolute top-1 bottom-1 -left-4 border-l-4 border-dotted border-status-diterima" />}
      <MarginCommentCount count={items.length} />
      {objek ? (
        <ObjekEditor
          objek={objek}
          label={label ?? ""}
          thesisId={thesisId}
          fieldRef={fieldRef}
          onChange={(next) => onChange(objekTeks(next))}
          onRemove={() => dispatch({ type: "remove", key })}
          onEnter={onEnter}
          onBackspaceAtStart={onBackspaceAtStart}
        />
      ) : (
        <RichField
          teks={teks}
          label={[name, ...description].join(", ")}
          placeholder={isTitle ? (bab > 0 ? "JUDUL BAB, MIS. PENDAHULUAN" : "JUDUL BAGIAN") : "Tulis paragraf di sini"}
          uppercase={isTitle}
          fieldRef={fieldRef}
          onChange={onChange}
          onEnter={onEnter}
          onBackspaceAtStart={onBackspaceAtStart}
          onDeleteAtEnd={onDeleteAtEnd}
          onPasteLines={onPasteLines}
          className={cn("-mx-2 px-2", paragraphClass(kind))}
        />
      )}
      {items.length > 0 && (
        <ul className="mt-2 mb-3 grid gap-2 text-left indent-0 font-sans text-sm leading-normal font-normal xl:hidden">
          {items.map((item) => (
            <li key={item.id} className={cn("border border-l-4 bg-card px-3 py-2", REVISION_TONE[item.status].edge)}>
              <div className="flex items-start gap-2">
                <CommentPin nomor={item.nomor} status={item.status} />
                <p>{item.komentar}</p>
              </div>
              <p className="mt-1 text-muted-foreground">
                Kutipan: <q>{item.kutipan}</q>
              </p>
              {item.catatanDosen && (
                <p className="mt-1">
                  <span className="font-semibold">Catatan pembimbing:</span> {item.catatanDosen}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

function CommentIndex({
  paragraphs,
  blockByFromId,
  onJump,
  onHover,
}: {
  paragraphs: BaseParagraph[];
  blockByFromId: Map<string, Block>;
  onJump: (paragraphId: string, kutipan: string) => void;
  onHover: (target: { item: Item; paragraphId: string } | null) => void;
}) {
  const entries = paragraphs.flatMap((paragraph) => paragraph.items.map((item) => ({ item, paragraph })));
  if (entries.length === 0) {
    return <p className="mt-2 text-sm text-muted-foreground">Tidak ada komentar yang perlu dikerjakan di versi ini.</p>;
  }
  return (
    <ol className="mt-3 grid gap-3">
      {entries.map(({ item, paragraph }) => {
        const block = blockByFromId.get(paragraph.id);
        const sekarang = block && clean(block.teks);
        const [progress, tone] = !block
          ? ["Paragrafnya kamu hapus.", "text-muted-foreground"]
          : sekarang === paragraph.teks
            ? ["Belum diubah.", "rounded bg-warning-background px-1.5 font-medium"]
            : plainText(sekarang!) === plainText(paragraph.teks)
              ? ["Baru format hurufnya yang diubah.", "text-muted-foreground"]
              : ["Sudah kamu ubah.", "font-medium text-accent-foreground"];
        const masihAda = !!block && plainText(block.teks).replace(/\s+/g, " ").includes(item.kutipan);
        return (
          <li
            key={item.id}
            data-card={item.id}
            onMouseEnter={() => onHover({ item, paragraphId: paragraph.id })}
            onMouseLeave={() => onHover(null)}
            onFocus={() => onHover({ item, paragraphId: paragraph.id })}
            onBlur={() => onHover(null)}
            className={cn("border border-l-4 bg-card p-3 text-sm", REVISION_TONE[item.status].edge)}
          >
            <div className="flex items-start gap-2">
              <CommentPin nomor={item.nomor} status={item.status} />
              <div className="min-w-0 flex-1">
                <p>{item.komentar}</p>
                <p className="mt-1 line-clamp-2 text-muted-foreground">
                  Kutipan: <q>{item.kutipan}</q>
                </p>
                {item.catatanDosen && (
                  <p className="mt-1">
                    <span className="font-semibold">Catatan pembimbing:</span> {item.catatanDosen}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className={tone}>{progress}</span>
                  <StatusBadge status={item.status} />
                </div>
                {block && (
                  <button
                    type="button"
                    onClick={() => onJump(paragraph.id, item.kutipan)}
                    className="mt-2 rounded-md font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {masihAda ? "Blok kutipannya" : "Ke paragrafnya"}
                  </button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Preview({
  thesisId,
  baseNomor,
  paragraphs,
  payload,
  changes,
  onBack,
  onSaved,
}: {
  thesisId: string;
  baseNomor: number;
  paragraphs: BaseParagraph[];
  payload: Payload;
  changes: { modified: number; added: number; deleted: BaseParagraph[]; total: number };
  onBack: () => void;
  onSaved: (nomor: number) => void;
}) {
  const rows = useMemo(() => buildChangeRows(paragraphs, payload), [paragraphs, payload]);
  const orphaned = changes.deleted.flatMap(({ items }) => items);

  async function submit(_error: string, formData: FormData) {
    const result = await saveDraft({
      thesisId,
      baseNomor,
      catatan: String(formData.get("catatan") ?? ""),
      paragraphs: payload,
    });
    if (!result.ok) return result.error;
    onSaved(result.nomor);
    return "";
  }
  const [error, action, pending] = useActionState(submit, "");

  return (
    <div className="mx-auto mt-2 max-w-[70ch] pb-10">
      <h2 className="font-draft text-xl font-semibold">
        {baseNomor > 0 ? `Perubahan dibanding versi ${baseNomor}` : "Isi draf pertama"}
      </h2>
      <p className="mt-1 text-muted-foreground">
        {baseNomor === 0
          ? `${payload.length} paragraf akan menjadi versi 1.`
          : changes.total === 0
            ? `Belum ada perubahan dibanding versi ${baseNomor}.`
            : `${changes.modified} paragraf diubah, ${changes.added} baru, ${changes.deleted.length} dihapus.`}
      </p>

      {orphaned.length > 0 && (
        <div className="mt-4 rounded-lg bg-warning-background px-4 py-3 text-sm">
          <p className="font-medium">{orphaned.length} komentar pembimbing ada di paragraf yang kamu hapus.</p>
          <p className="mt-1">
            Komentarnya tetap tampil di versi baru, di bagian &quot;paragraf yang sudah dihapus&quot;. Jika penghapusan itu
            perbaikannya, tandai sudah diperbaiki setelah menyimpan.
          </p>
        </div>
      )}

      <form action={action} className="mt-6 grid gap-3 sheet p-5">
        <Label htmlFor="catatan-versi">Catatan untuk pembimbing (opsional)</Label>
        <Textarea
          id="catatan-versi"
          name="catatan"
          maxLength={1000}
          placeholder="Bagian yang sudah diperbaiki di versi ini"
          autoFocus
        />
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending || payload.length === 0 || (baseNomor > 0 && changes.total === 0)}>
            {pending ? "Menyimpan versi..." : `Simpan sebagai versi ${baseNomor + 1}`}
          </Button>
          <Button type="button" variant="ghost" onClick={onBack}>
            Kembali menulis
          </Button>
        </div>
      </form>

      {payload.length > 0 && (
        <div className="mt-10">
          <ChangeList rows={rows} />
        </div>
      )}
    </div>
  );
}
