"use client";

import { cn } from "cn";
import { memo, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { type Mark, parseInline, type Run, toMarkup } from "@/lib/skripsi/inline";

export type Caret = { start: number; end: number };

const TAG_MARK: Record<string, Mark> = { B: "b", STRONG: "b", I: "i", EM: "i", SUP: "sup", SUB: "sub" };
const ALLOWED_FORMAT = new Set(["formatBold", "formatItalic", "formatSuperscript", "formatSubscript"]);

function renderMarkup(element: HTMLElement, teks: string) {
  const nodes = parseInline(teks).map(({ text, marks }) =>
    marks.reduceRight<Node>((child, mark) => {
      const wrapper = document.createElement(mark);
      wrapper.append(child);
      return wrapper;
    }, document.createTextNode(text)),
  );
  element.replaceChildren(...nodes);
}

/** Isi bidang sebagai teks berformat, termasuk tag atau gaya yang dibuat peramban untuk Ctrl+B dan Ctrl+I. */
function readMarkup(element: HTMLElement): string {
  const runs: Run[] = [];
  const walk = (node: Node, marks: readonly Mark[]) => {
    if (node.nodeType === Node.TEXT_NODE) {
      runs.push({ text: (node.textContent ?? "").replace(/ /g, " "), marks });
      return;
    }
    if (!(node instanceof HTMLElement) || node.tagName === "BR") return;
    const next = new Set(marks);
    if (TAG_MARK[node.tagName]) next.add(TAG_MARK[node.tagName]);
    const { fontStyle, fontWeight, verticalAlign } = node.style;
    if (fontStyle === "italic") next.add("i");
    if (fontWeight === "bold" || Number(fontWeight) >= 600) next.add("b");
    if (verticalAlign === "super") next.add("sup");
    if (verticalAlign === "sub") next.add("sub");
    if (/^(DIV|P)$/.test(node.tagName) && runs.length > 0) runs.push({ text: " ", marks: [] });
    node.childNodes.forEach((child) => walk(child, [...next]));
  };
  element.childNodes.forEach((child) => walk(child, []));
  return toMarkup(runs);
}

/** Posisi kursor dihitung pada teks polos, sama dengan posisi di lib/editor/blocks.ts. */
export function caretOffsets(element: HTMLElement): Caret | null {
  const selection = document.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) return null;
  const measure = (container: Node, offset: number) => {
    const before = document.createRange();
    before.selectNodeContents(element);
    before.setEnd(container, offset);
    return before.toString().length;
  };
  return { start: measure(range.startContainer, range.startOffset), end: measure(range.endContainer, range.endOffset) };
}

/** Rentang DOM untuk posisi teks polos `start` sampai `end` di dalam bidang. */
export function rangeAt(element: HTMLElement, start: number, end = start) {
  const point = (offset: number): [Node, number] => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let remaining = offset;
    let last: Text | null = null;
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      if (remaining <= node.length) return [node, remaining];
      remaining -= node.length;
      last = node;
    }
    return last ? [last, last.length] : [element, element.childNodes.length];
  };
  const range = document.createRange();
  range.setStart(...point(start));
  range.setEnd(...point(end));
  return range;
}

export function placeCaret(element: HTMLElement, start: number, end = start) {
  const selection = document.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(rangeAt(element, start, end));
}

type ScriptCommand = "subscript" | "superscript";
const pendingExit = new WeakMap<HTMLElement, { tag: "sub" | "sup"; node: Node; offset: number }>();

/** queryCommandState Chrome salah di ujung <sub>/<sup>, jadi posisinya dicek langsung di DOM. */
export function caretInScript(command: ScriptCommand) {
  const node = document.getSelection()?.anchorNode;
  const tag = command === "subscript" ? "sub" : "sup";
  return !!(node instanceof Element ? node : node?.parentElement)?.closest(`[contenteditable] ${tag}`);
}

/**
 * Chrome tidak bisa mematikan subskrip/superskrip saat tidak ada teks yang diblok, jadi
 * huruf berikutnya diketik sendiri di luar tag itu (lihat beforeinput di RichField).
 */
export function toggleScript(field: HTMLElement, command: ScriptCommand) {
  const selection = document.getSelection();
  if (selection?.isCollapsed && selection.rangeCount && caretInScript(command)) {
    const { startContainer: node, startOffset: offset } = selection.getRangeAt(0);
    pendingExit.set(field, { tag: command === "subscript" ? "sub" : "sup", node, offset });
    return;
  }
  pendingExit.delete(field);
  document.execCommand(command);
}

function exitScript(field: HTMLElement, event: InputEvent) {
  const pending = pendingExit.get(field);
  pendingExit.delete(field);
  const range = document.getSelection()?.getRangeAt(0);
  if (!pending || !range?.collapsed || !event.data || range.startContainer !== pending.node || range.startOffset !== pending.offset) {
    return;
  }
  const node = range.startContainer;
  const host = (node instanceof Element ? node : node.parentElement)?.closest(pending.tag);
  if (!host || !field.contains(host)) return;
  event.preventDefault();
  const tail = document.createRange();
  tail.setStart(range.startContainer, range.startOffset);
  tail.setEndAfter(host);
  const rest = tail.extractContents();
  const text = document.createTextNode(event.data);
  host.after(text, rest);
  const caret = document.createRange();
  caret.setStart(text, text.length);
  document.getSelection()?.removeAllRanges();
  document.getSelection()?.addRange(caret);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Pindah ke bidang sebelum atau sesudahnya dengan panah, seperti berpindah baris di Word. */
export function moveFocus(from: HTMLElement, step: -1 | 1) {
  const fields = [...(from.closest("[data-editor]")?.querySelectorAll<HTMLElement>("[data-block]") ?? [])];
  const target = fields[fields.indexOf(from) + step];
  if (!target) return false;
  target.focus();
  if (target.isContentEditable) {
    const offset = step < 0 ? (target.textContent?.length ?? 0) : 0;
    placeCaret(target, offset);
  }
  return true;
}

type Props = {
  teks: string;
  onChange: (teks: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
  /** Judul selalu kapital. */
  uppercase?: boolean;
  fieldRef?: (element: HTMLElement | null) => void;
  onEnter?: (caret: Caret) => void;
  onBackspaceAtStart?: () => void;
  onDeleteAtEnd?: () => void;
  onPasteLines?: (lines: string[], caret: Caret) => void;
  onFocus?: () => void;
};

/**
 * Bidang teks yang langsung menampilkan huruf miring, tebal, superskrip, dan subskrip.
 * Isinya tidak dikendalikan React saat mengetik; hanya diganti jika teks berubah dari
 * luar (urungkan, ganti gaya), supaya kursor tidak melompat.
 */
export const RichField = memo(function RichField({
  teks,
  onChange,
  label,
  placeholder,
  className,
  uppercase,
  fieldRef,
  onEnter,
  onBackspaceAtStart,
  onDeleteAtEnd,
  onPasteLines,
  onFocus,
}: Props) {
  const element = useRef<HTMLDivElement | null>(null);
  const shown = useRef<string | null>(null);
  const enter = useRef(onEnter);
  useEffect(() => {
    enter.current = onEnter;
  });

  useLayoutEffect(() => {
    if (!element.current || shown.current === teks) return;
    renderMarkup(element.current, teks);
    shown.current = teks;
  }, [teks]);

  // Enter dari papan ketik ponsel dan menu Edit peramban hanya terlihat sebagai beforeinput.
  useEffect(() => {
    const field = element.current;
    if (!field) return;
    function onBeforeInput(event: InputEvent) {
      const type = event.inputType;
      if (type === "insertParagraph" || type === "insertLineBreak") {
        event.preventDefault();
        const caret = caretOffsets(field!);
        if (caret) enter.current?.(caret);
      } else if (type.startsWith("history") || type === "insertFromDrop" || (type.startsWith("format") && !ALLOWED_FORMAT.has(type))) {
        event.preventDefault();
      } else if (type === "insertText") {
        exitScript(field!, event);
      }
    }
    field.addEventListener("beforeinput", onBeforeInput);
    return () => field.removeEventListener("beforeinput", onBeforeInput);
  }, []);

  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      element.current = node;
      fieldRef?.(node);
    },
    [fieldRef],
  );

  function onInput() {
    const field = element.current!;
    if (uppercase) {
      const caret = caretOffsets(field);
      let changed = false;
      const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        const upper = node.data.toLocaleUpperCase("id");
        if (upper !== node.data) {
          node.data = upper;
          changed = true;
        }
      }
      if (changed && caret) placeCaret(field, caret.start, caret.end);
    }
    if (!field.textContent) field.replaceChildren();
    const value = readMarkup(field);
    shown.current = value;
    onChange(value);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const field = event.currentTarget;
    const mod = event.ctrlKey || event.metaKey;
    if (mod && event.key.toLowerCase() === "u") {
      event.preventDefault();
      return;
    }
    // Ctrl+= subskrip dan Ctrl+Shift+= superskrip, seperti di Word.
    if (mod && (event.key === "=" || event.key === "+")) {
      event.preventDefault();
      toggleScript(field, event.shiftKey || event.key === "+" ? "superscript" : "subscript");
      return;
    }
    if (event.key === "Enter") {
      if (event.nativeEvent.isComposing) return;
      event.preventDefault();
      const caret = caretOffsets(field);
      if (caret) onEnter?.(caret);
      return;
    }
    const caret = caretOffsets(field);
    if (!caret || caret.start !== caret.end) return;
    const length = field.textContent?.length ?? 0;
    if (event.key === "Backspace" && caret.start === 0 && onBackspaceAtStart) {
      event.preventDefault();
      onBackspaceAtStart();
    } else if (event.key === "Delete" && caret.start === length && onDeleteAtEnd) {
      event.preventDefault();
      onDeleteAtEnd();
    } else if ((event.key === "ArrowUp" || event.key === "ArrowLeft") && caret.start === 0) {
      if (moveFocus(field, -1)) event.preventDefault();
    } else if ((event.key === "ArrowDown" || event.key === "ArrowRight") && caret.start === length) {
      if (moveFocus(field, 1)) event.preventDefault();
    }
  }

  function onPaste(event: React.ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const caret = caretOffsets(event.currentTarget);
    // Setiap baris dari Word atau PDF menjadi paragraf sendiri.
    if (lines.length > 1 && onPasteLines && caret) onPasteLines(lines, caret);
    else document.execCommand("insertText", false, lines.join(" "));
  }

  return (
    <div
      ref={setRef}
      role="textbox"
      aria-label={label}
      aria-placeholder={placeholder}
      data-block=""
      data-placeholder={placeholder}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      lang="id"
      onInput={onInput}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      onDrop={(event) => event.preventDefault()}
      onFocus={onFocus}
      className={cn(
        "rounded-sm break-words whitespace-pre-wrap outline-none empty:before:pointer-events-none empty:before:font-normal empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)] focus-visible:bg-selected/50 focus-visible:ring-2 focus-visible:ring-ring/40",
        className,
      )}
    />
  );
});
