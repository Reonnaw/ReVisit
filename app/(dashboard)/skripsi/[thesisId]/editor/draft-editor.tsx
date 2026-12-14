"use client";

import { Plus, Redo2, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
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
import { ChangeList } from "@/components/change-list";
import { MarginCommentCount, PaperSheet, paragraphClass } from "@/components/paper-sheet";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  type Block,
  type EditorAction,
  editorReducer,
  initialEditorState,
  isPlaceholder,
  isSubheading,
} from "@/lib/editor/blocks";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { babLabel, groupByBab } from "@/lib/labels";
import { buildChangeRows } from "@/lib/matching/changes";
import { saveDraft } from "./actions";

type Item = {
  id: string;
  kutipan: string;
  komentar: string;
  status: RevisionStatus;
  catatanDosen: string | null;
};
type BaseParagraph = { id: string; bab: number; teks: string; items: Item[] };
type Props = { thesisId: string; baseNomor: number; paragraphs: BaseParagraph[] };
type StoredDraft = { baseNomor: number; blocks: Block[]; savedAt: number };
type BlockStatus = "same" | "modified" | "new";

const NO_ITEMS: Item[] = [];
const subscribeNothing = () => () => {};

/** Teks seperti yang akan disimpan server. */
function clean(teks: string) {
  return teks.replace(/\s+/g, " ").trim();
}

function sameContent(a: Block[], b: Block[]) {
  return a.length === b.length && a.every((block, i) => block.teks === b[i].teks && block.bab === b[i].bab && block.fromId === b[i].fromId);
}

function readStoredDraft(key: string): StoredDraft | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "null") as StoredDraft | null;
    return stored && Array.isArray(stored.blocks) && stored.blocks.length > 0 ? stored : null;
  } catch {
    return null;
  }
}

const jamFormat = new Intl.DateTimeFormat("id-ID", { timeStyle: "short" });

// Draf disimpan di browser, jadi editor baru dirender setelah halaman tiba di browser.
export function DraftEditor(props: Props) {
  const isClient = useSyncExternalStore(subscribeNothing, () => true, () => false);
  if (!isClient) return <p className="mt-8 text-muted-foreground">Menyiapkan editor...</p>;
  return <Editor {...props} />;
}

function Editor({ thesisId, baseNomor, paragraphs }: Props) {
  const router = useRouter();
  const storageKey = `revisit:draf:${thesisId}`;
  const baseBlocks = useMemo<Block[]>(
    () =>
      paragraphs.length > 0
        ? paragraphs.map(({ id, bab, teks }) => ({ key: id, fromId: id, bab, teks }))
        : [{ key: "awal", fromId: null, bab: 1, teks: "" }],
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

  const fields = useRef(new Map<string, HTMLTextAreaElement>());
  const register = useCallback((key: string, element: HTMLTextAreaElement | null) => {
    if (element) fields.current.set(key, element);
    else fields.current.delete(key);
  }, []);
  useLayoutEffect(() => {
    if (!state.focus) return;
    const element = fields.current.get(state.focus.key);
    element?.focus();
    element?.setSelectionRange(state.focus.offset, state.focus.offset);
  }, [state.focus]);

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

  const blockByFromId = useMemo(
    () => new Map(state.blocks.flatMap((block) => (block.fromId && clean(block.teks) ? [[block.fromId, block]] : []))),
    [state.blocks],
  );
  const changes = useMemo(() => {
    let modified = 0;
    let added = 0;
    for (const block of state.blocks) {
      if (!clean(block.teks)) continue;
      const base = block.fromId ? baseById.get(block.fromId) : undefined;
      if (!base) added++;
      else if (clean(block.teks) !== base.teks || block.bab !== base.bab) modified++;
    }
    const deleted = paragraphs.filter(({ id }) => !blockByFromId.has(id));
    return { modified, added, deleted, total: modified + added + deleted.length };
  }, [state.blocks, baseById, blockByFromId, paragraphs]);
  const wordCount = useMemo(
    () => state.blocks.reduce((sum, { teks }) => sum + (isPlaceholder(teks) ? 0 : clean(teks).split(" ").filter(Boolean).length), 0),
    [state.blocks],
  );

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

  function jumpTo(paragraphId: string) {
    const block = blockByFromId.get(paragraphId);
    const element = block && fields.current.get(block.key);
    if (!element) return;
    element.scrollIntoView({ block: "center" });
    element.focus({ preventScroll: true });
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
  const groups = groupByBab(state.blocks);

  return (
    <div className="mt-6">
      <div className="sticky top-0 z-10 -mx-4 border-b bg-background px-4 py-3 sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="mr-auto min-w-0 text-sm">
            <p className="font-semibold">{baseNomor > 0 ? `Menyunting versi ${baseNomor}` : "Draf pertama"}</p>
            <p className="text-muted-foreground" aria-live="polite">
              {wordCount.toLocaleString("id-ID")} kata, {autosaveText}
            </p>
          </div>
          {mode === "tulis" && (
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                className="size-10 px-0"
                aria-label="Urungkan (Ctrl+Z)"
                disabled={state.past.length === 0}
                onClick={() => dispatch({ type: "undo" })}
              >
                <Undo2 aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="size-10 px-0"
                aria-label="Ulangi (Ctrl+Shift+Z)"
                disabled={state.future.length === 0}
                onClick={() => dispatch({ type: "redo" })}
              >
                <Redo2 aria-hidden />
              </Button>
            </div>
          )}
          <div className="flex rounded-lg border bg-card p-0.5" role="group" aria-label="Tampilan editor">
            <Button type="button" variant="ghost" aria-pressed={mode === "tulis"} onClick={() => setMode("tulis")} className="aria-pressed:bg-selected aria-pressed:text-accent-foreground">
              Tulis
            </Button>
            <Button type="button" variant="ghost" aria-pressed={mode === "pratinjau"} onClick={() => setMode("pratinjau")} className="aria-pressed:bg-selected aria-pressed:text-accent-foreground">
              Pratinjau perubahan
              <span className="tabular-nums">({changes.total})</span>
            </Button>
          </div>
        </div>
      </div>

      {notice && (
        <div role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-warning-background px-4 py-3 text-sm">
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

      {mode === "tulis" ? (
        <div className="mt-6 grid gap-10 xl:grid-cols-[minmax(0,1fr)_16rem]">
          <div data-editor className="min-w-0" onKeyDown={onEditorKeyDown}>
            {groups.map(({ bab, items }, index) => (
              <PaperSheet key={`${bab}-${index}`} bab={bab}>
                {items.map((block, position) => {
                  const base = block.fromId ? baseById.get(block.fromId) : undefined;
                  const status: BlockStatus = !base ? "new" : clean(block.teks) !== base.teks ? "modified" : "same";
                  return (
                    <BlockRow
                      key={block.key}
                      block={block}
                      position={position + 1}
                      status={status}
                      items={base?.items ?? NO_ITEMS}
                      dispatch={dispatch}
                      register={register}
                    />
                  );
                })}
              </PaperSheet>
            ))}
            <div className="mx-auto max-w-[21cm]">
              <Button type="button" variant="outline" onClick={() => dispatch({ type: "addChapter", newKey: crypto.randomUUID() })}>
                <Plus aria-hidden />
                Tambah Bab {maxBab + 1}
              </Button>
              <dl className="mt-8 grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
                <div><dt className="inline font-medium text-foreground">Enter</dt> <dd className="inline">paragraf baru</dd></div>
                <div><dt className="inline font-medium text-foreground">Backspace di awal</dt> <dd className="inline">gabung ke paragraf atas</dd></div>
                <div><dt className="inline font-medium text-foreground">Ctrl+Z / Ctrl+Shift+Z</dt> <dd className="inline">urungkan / ulangi</dd></div>
                <div><dt className="inline font-medium text-foreground">Ctrl+S</dt> <dd className="inline">pratinjau lalu simpan versi</dd></div>
                <div className="flex items-center gap-2"><span aria-hidden className="h-4 w-1 rounded-full bg-brand" /> <span>garis penuh: paragraf diubah</span></div>
                <div className="flex items-center gap-2"><span aria-hidden className="h-4 border-l-4 border-dotted border-status-diterima" /> <span>garis titik: paragraf baru</span></div>
              </dl>
            </div>
          </div>

          <aside aria-labelledby="komentar-heading" className="hidden xl:block">
            <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pb-4">
              <h2 id="komentar-heading" className="text-sm font-semibold">
                Komentar pembimbing
              </h2>
              <CommentIndex paragraphs={paragraphs} blockByFromId={blockByFromId} onJump={jumpTo} />
            </div>
          </aside>
        </div>
      ) : (
        <Preview
          thesisId={thesisId}
          baseNomor={baseNomor}
          paragraphs={paragraphs}
          blocks={state.blocks}
          changes={changes}
          onBack={() => setMode("tulis")}
          onSaved={(nomor) => {
            localStorage.removeItem(storageKey);
            router.push(`/skripsi/${thesisId}/versi/${nomor}`);
          }}
        />
      )}
    </div>
  );
}

function moveFocus(from: HTMLTextAreaElement, step: -1 | 1) {
  const fields = [...(from.closest("[data-editor]")?.querySelectorAll<HTMLTextAreaElement>("textarea[data-block]") ?? [])];
  const target = fields[fields.indexOf(from) + step];
  if (!target) return false;
  target.focus();
  const offset = step < 0 ? target.value.length : 0;
  target.setSelectionRange(offset, offset);
  return true;
}

const BlockRow = memo(function BlockRow({
  block,
  position,
  status,
  items,
  dispatch,
  register,
}: {
  block: Block;
  position: number;
  status: BlockStatus;
  items: Item[];
  dispatch: Dispatch<EditorAction>;
  register: (key: string, element: HTMLTextAreaElement | null) => void;
}) {
  const { key, teks, bab } = block;

  if (isPlaceholder(teks)) {
    const label = teks.slice(1, -1);
    return (
      <div className="my-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed bg-muted px-4 py-2 font-sans text-sm text-muted-foreground">
        <span>{label} dari file Word, tidak bisa disunting di editor</span>
        <Button type="button" variant="ghost" onClick={() => dispatch({ type: "remove", key })}>
          Hapus {label.toLowerCase()}
        </Button>
      </div>
    );
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const element = event.currentTarget;
    const { selectionStart: start, selectionEnd: end, value } = element;
    const collapsed = start === end;
    if (event.key === "Enter") {
      if (event.nativeEvent.isComposing) return;
      event.preventDefault();
      dispatch({ type: "split", key, start, end, newKey: crypto.randomUUID() });
    } else if (event.key === "Backspace" && collapsed && start === 0) {
      event.preventDefault();
      dispatch({ type: "mergeBackward", key });
    } else if (event.key === "Delete" && collapsed && start === value.length) {
      event.preventDefault();
      dispatch({ type: "mergeForward", key });
    } else if ((event.key === "ArrowUp" || event.key === "ArrowLeft") && collapsed && start === 0) {
      if (moveFocus(element, -1)) event.preventDefault();
    } else if ((event.key === "ArrowDown" || event.key === "ArrowRight") && collapsed && start === value.length) {
      if (moveFocus(element, 1)) event.preventDefault();
    }
  }

  function onPaste(event: React.ClipboardEvent<HTMLTextAreaElement>) {
    const text = event.clipboardData.getData("text/plain");
    if (!/[\r\n]/.test(text)) return;
    event.preventDefault();
    // Setiap baris dari Word atau PDF menjadi paragraf sendiri.
    const lines = text.split(/\r?\n/).map(clean).filter(Boolean);
    const { selectionStart: start, selectionEnd: end } = event.currentTarget;
    dispatch({ type: "paste", key, start, end, lines, newKeys: lines.slice(1).map(() => crypto.randomUUID()) });
  }

  const heading = isSubheading(teks);
  const description = [
    status === "modified" ? "diubah" : status === "new" ? "baru" : "",
    items.length > 0 ? `${items.length} komentar pembimbing` : "",
  ].filter(Boolean);

  return (
    <div className="relative">
      {status === "modified" && <span aria-hidden className="absolute top-1 bottom-1 -left-4 w-1 rounded-full bg-brand" />}
      {status === "new" && <span aria-hidden className="absolute top-1 bottom-1 -left-4 border-l-4 border-dotted border-status-diterima" />}
      <MarginCommentCount count={items.length} />
      <textarea
        ref={(element) => register(key, element)}
        data-block
        rows={1}
        value={teks}
        aria-label={[`${babLabel(bab)}, ${heading ? "subjudul" : "paragraf"} ${position}`, ...description].join(", ")}
        placeholder="Tulis paragraf di sini"
        onChange={(event) =>
          dispatch({ type: "edit", key, teks: event.target.value.replace(/[\r\n]+/g, " "), now: Date.now() })
        }
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        className={`-mx-2 block w-[calc(100%+1rem)] resize-none overflow-hidden rounded-sm bg-transparent px-2 field-sizing-content placeholder:text-muted-foreground focus-visible:bg-selected/60 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none ${paragraphClass(teks)}`}
      />
      {items.length > 0 && (
        <ul className="mt-2 mb-3 grid gap-2 font-sans text-sm leading-normal xl:hidden">
          {items.map((item) => (
            <li key={item.id} className="rounded-lg border bg-card px-3 py-2">
              <StatusBadge status={item.status} />
              <p className="mt-1">{item.komentar}</p>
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
}: {
  paragraphs: BaseParagraph[];
  blockByFromId: Map<string, Block>;
  onJump: (paragraphId: string) => void;
}) {
  const entries = paragraphs.flatMap((paragraph) => paragraph.items.map((item) => ({ item, paragraph })));
  if (entries.length === 0) {
    return <p className="mt-2 text-sm text-muted-foreground">Tidak ada komentar yang perlu dikerjakan di versi ini.</p>;
  }
  return (
    <ol className="mt-3 grid gap-3">
      {entries.map(({ item, paragraph }) => {
        const block = blockByFromId.get(paragraph.id);
        const progress = !block
          ? "Paragrafnya kamu hapus."
          : clean(block.teks) !== paragraph.teks
            ? "Paragrafnya sudah kamu ubah."
            : "Paragrafnya belum diubah.";
        return (
          <li key={item.id} className="rounded-lg border bg-card p-3 text-sm">
            <StatusBadge status={item.status} />
            <p className="mt-1">{item.komentar}</p>
            <p className="mt-1 line-clamp-2 text-muted-foreground">
              Kutipan: <q>{item.kutipan}</q>
            </p>
            {item.catatanDosen && (
              <p className="mt-1">
                <span className="font-semibold">Catatan pembimbing:</span> {item.catatanDosen}
              </p>
            )}
            <p className="mt-1 text-muted-foreground">{progress}</p>
            {block && (
              <button
                type="button"
                onClick={() => onJump(paragraph.id)}
                className="mt-2 rounded-md font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                Ke paragrafnya
              </button>
            )}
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
  blocks,
  changes,
  onBack,
  onSaved,
}: {
  thesisId: string;
  baseNomor: number;
  paragraphs: BaseParagraph[];
  blocks: Block[];
  changes: { modified: number; added: number; deleted: BaseParagraph[]; total: number };
  onBack: () => void;
  onSaved: (nomor: number) => void;
}) {
  const payload = useMemo(
    () =>
      blocks
        .map(({ bab, teks, fromId }) => ({ bab, teks: clean(teks), fromId }))
        .filter(({ teks }) => teks),
    [blocks],
  );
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
    <div className="mx-auto mt-8 max-w-[70ch]">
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

      <form action={action} className="mt-6 grid gap-3 rounded-xl border bg-card p-5 shadow-sm">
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
