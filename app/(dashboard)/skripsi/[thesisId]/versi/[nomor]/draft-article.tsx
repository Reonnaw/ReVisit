"use client";

import { cn } from "cn";
import { ChevronDown, ChevronUp, CircleAlert, GitCompareArrows, MessageSquarePlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useActionState, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CommentLeader } from "@/components/comment-leader";
import { DiffText } from "@/components/diff-text";
import { Formatted } from "@/components/inline-text";
import { MarginCommentCount, PaperSheet, paragraphClass } from "@/components/paper-sheet";
import { ObjekView } from "@/components/skripsi-objek";
import { CommentPin, REVISION_DOT, REVISION_TONE, STATUS_URGENCY, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { babHeading, REVISION_STATUS_LABEL } from "@/lib/labels";
import type { DiffPart } from "@/lib/matching/diff";
import { commentPieces } from "@/lib/revision/highlight";
import { canClaim } from "@/lib/revision/status";
import { type Kind, parseObjek, plainText, type Sheet } from "@/lib/skripsi/format";
import { addComment, claimItem } from "./actions";
import { CommentEditor } from "./comment-editor";

type Item = {
  id: string;
  kutipan: string;
  komentar: string;
  status: RevisionStatus;
  catatanKlaim: string | null;
  catatanDosen: string | null;
  versiDibuat: number;
  /** Perubahan paragraf sejak versi `nomor`; null jika komentarnya dari versi ini. */
  sejak: { nomor: number; berubah: "tidak" | "format" | "teks"; parts: DiffPart[] | null } | null;
};
type Paragraph = { id: string; bab: number; teks: string; items: Item[] };
type Draft = { paragraphId: string; kutipan: string };
type Filter = "SEMUA" | RevisionStatus;
/** `bagian` adalah nama bab atau bagian tempat komentar berada, untuk pengelompokan di panel. */
type Entry = { item: Item; nomor: number; bagian: string };

const KUTIPAN_MAX = 300;
const FILTERS: Filter[] = ["SEMUA", "TERBUKA", "DITOLAK", "DIKLAIM", "DITERIMA"];
const QUICK_NOTES = [
  "Tambahkan sumber rujukannya.",
  "Istilah asing ditulis miring.",
  "Kalimat terlalu panjang, pecah menjadi dua.",
  "Perbaiki ejaan sesuai EYD.",
  "Jelaskan maksudnya lebih rinci.",
  "Sesuaikan dengan rumusan masalah.",
];

function paragraphOf(node: Node | null) {
  const element = node instanceof Element ? node : node?.parentElement;
  return element?.closest<HTMLElement>("[data-paragraph-id]") ?? null;
}

/** Tempat komentar di naskah: sorotan kutipannya, atau paragrafnya jika kutipan tidak bisa disorot. */
function anchorOf(id: string) {
  return (
    document.querySelector<HTMLElement>(`mark[data-items~="${id}"]`) ??
    document.querySelector<HTMLElement>(`[data-anchor~="${id}"]`)
  );
}

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

export function DraftArticle({
  thesisId,
  sheets,
  orphanItems,
  canComment,
  canClaimItems,
}: {
  thesisId: string;
  sheets: Sheet<Paragraph>[];
  orphanItems: Item[];
  canComment: boolean;
  canClaimItems: boolean;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("SEMUA");
  const articleRef = useRef<HTMLElement>(null);

  // Blok teks di satu paragraf membuka panel komentar. Blok yang melewati
  // beberapa paragraf diabaikan karena item revisi menempel pada satu paragraf.
  useEffect(() => {
    if (!canComment) return;
    function onSelectionChange() {
      const selection = document.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      const paragraph = paragraphOf(range.startContainer);
      if (!paragraph || paragraph !== paragraphOf(range.endContainer)) return;
      const kutipan = selection.toString().replace(/\s+/g, " ").trim();
      if (kutipan) setDraft({ paragraphId: paragraph.dataset.paragraphId!, kutipan });
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, [canComment]);

  // Nomor mengikuti urutan naskah, sama dengan editor; komentar di paragraf yang dihapus menyusul di akhir.
  const entries = useMemo<Entry[]>(() => {
    const inText = sheets.flatMap(({ bab, title, items }) => {
      const judul = title ? plainText(title.teks) : "";
      const bagian = bab > 0 ? [babHeading(bab), judul].filter(Boolean).join(" · ") : judul || "Bagian awal";
      return [...(title ? [title] : []), ...items.map(({ block }) => block)].flatMap((paragraph) =>
        paragraph.items.map((item) => ({ item, bagian })),
      );
    });
    return [...inText, ...orphanItems.map((item) => ({ item, bagian: "Paragraf yang dihapus" }))].map((entry, i) => ({
      ...entry,
      nomor: i + 1,
    }));
  }, [sheets, orphanItems]);
  const nomorById = useMemo(() => new Map(entries.map(({ item, nomor }) => [item.id, nomor])), [entries]);
  const visible = useMemo(
    () => entries.filter(({ item }) => filter === "SEMUA" || item.status === filter),
    [entries, filter],
  );
  const shown = useMemo(() => new Set(visible.map(({ item }) => item.id)), [visible]);
  const statusById = useMemo(() => new Map(entries.map(({ item }) => [item.id, item.status])), [entries]);

  const showInText = useCallback((id: string) => {
    setActiveId(id);
    anchorOf(id)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);
  const showCard = useCallback((id: string) => {
    setActiveId(id);
    // Kartu di panel samping (layar lebar) atau di bawah paragrafnya (layar sempit), mana yang terlihat.
    const cards = document.querySelectorAll<HTMLElement>(`[data-card="${id}"]`);
    [...cards].find((card) => card.offsetParent !== null)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  const step = useCallback(
    (direction: 1 | -1) => {
      if (visible.length === 0) return;
      const index = visible.findIndex(({ item }) => item.id === activeId);
      const next = visible[(index + direction + visible.length) % visible.length] ?? visible[0];
      if (index < 0 && direction < 0) return showInText(visible.at(-1)!.item.id);
      showInText(next.item.id);
      showCard(next.item.id);
    },
    [visible, activeId, showInText, showCard],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      if (event.key === "j") step(1);
      else if (event.key === "k") step(-1);
      else if (event.key === "Escape") setActiveId(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step]);

  // Sorotan komentar yang sedang dipilih atau ditunjuk ditebalkan lewat CSS, supaya naskah tidak dirender ulang.
  const emphasis = [activeId, hoverId]
    .filter((id): id is string => !!id && shown.has(id))
    .map((id) => {
      const color = `var(--status-${statusById.get(id)!.toLowerCase()})`;
      return `mark[data-items~="${id}"]{background-color:color-mix(in oklab,${color} 35%,transparent);box-shadow:0 0 0 2px ${color}}[data-anchor~="${id}"]:not(:has(mark[data-items~="${id}"])){outline:2px solid ${color};outline-offset:6px;border-radius:2px}`;
    })
    .join("");

  const leaderId = hoverId && shown.has(hoverId) ? hoverId : null;
  const leaderTarget = useCallback(
    () =>
      leaderId
        ? ([...document.querySelectorAll(`mark[data-items~="${leaderId}"]`)].at(-1) ??
          document.querySelector(`[data-anchor~="${leaderId}"]`))
        : null,
    [leaderId],
  );

  const block = (paragraph: Paragraph, kind: Kind, label: string | null) => (
    <ParagraphBlock
      key={paragraph.id}
      thesisId={thesisId}
      paragraph={paragraph}
      kind={kind}
      label={label}
      nomorById={nomorById}
      shown={shown}
      canComment={canComment}
      canClaimItems={canClaimItems}
      activeId={paragraph.items.some((item) => item.id === activeId) ? activeId : null}
      onPick={showCard}
      onComment={setDraft}
    />
  );
  const summary = (
    <CommentSummary entries={entries} visible={visible} activeId={activeId} filter={filter} onFilter={setFilter} onStep={step} />
  );

  return (
    <div
      className={cn(
        "mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_0.75rem_18rem]",
        draft && "pb-96",
      )}
    >
      {emphasis && <style>{emphasis}</style>}
      {leaderId && <CommentLeader id={leaderId} status={statusById.get(leaderId)!} target={leaderTarget} />}
      <div className="min-w-0">
        {entries.length > 0 && <div className="mx-auto mb-6 max-w-[21cm] sheet p-4 xl:hidden">{summary}</div>}
        {orphanItems.length > 0 && (
          <section aria-labelledby="orphan-heading" className="mx-auto mb-8 max-w-[21cm]">
            <h2 id="orphan-heading" className="font-draft text-2xl font-semibold">
              Komentar pada paragraf yang sudah dihapus
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Paragrafnya tidak ada lagi di versi ini. Jika penghapusan itu memang perbaikannya, tandai sudah diperbaiki.
            </p>
            <ul className="mt-3 grid gap-2">
              {orphanItems.map((item) => (
                <CommentCard
                  key={item.id}
                  thesisId={thesisId}
                  item={item}
                  nomor={nomorById.get(item.id)!}
                  active={item.id === activeId}
                  canClaimItem={canClaimItems && canClaim(item.status)}
                  canEditItem={canComment && item.status === "TERBUKA"}
                  anchor
                />
              ))}
            </ul>
          </section>
        )}
        <article
          ref={articleRef}
          onMouseOver={(event) => {
            const mark = (event.target as Element).closest("mark[data-items]");
            setHoverId(mark?.getAttribute("data-items")?.split(" ")[0] ?? null);
          }}
          onMouseLeave={() => setHoverId(null)}
        >
          {sheets.map(({ bab, title, items }) => (
            <PaperSheet
              key={(title ?? items[0].block).id}
              bab={bab}
              title={title && block(title, bab > 0 ? "judulBab" : "judulBagian", null)}
            >
              {items.map(({ block: paragraph, kind, label }) => block(paragraph, kind, label))}
            </PaperSheet>
          ))}
        </article>
      </div>

      <div className="hidden xl:block">
        {entries.length > 0 && (
          <CommentMap
            articleRef={articleRef}
            entries={visible}
            activeId={activeId}
            onPick={(id) => {
              showInText(id);
              showCard(id);
            }}
          />
        )}
      </div>

      <aside aria-label="Komentar pembimbing" className="hidden xl:block">
        <div className="sticky top-28 flex max-h-[calc(100vh-8rem)] flex-col">
          {entries.length === 0 ? (
            <>
              <h2 className="text-sm font-semibold">Komentar pembimbing</h2>
              <p className="mt-2 text-sm text-muted-foreground">Belum ada komentar di versi ini.</p>
            </>
          ) : (
            <>
              {summary}
              <div data-leader-clip className="-mx-1 mt-3 grid min-h-0 gap-2.5 overflow-y-auto px-1 pt-0.5 pb-4">
                {groupByBagian(visible).map(({ bagian, entries: group }, i) => (
                  <section key={i} aria-label={bagian}>
                    <h3 aria-hidden className="mb-1.5 truncate text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      {bagian}
                    </h3>
                    <ul className="grid gap-2.5">
                      {group.map(({ item, nomor }) => (
                        <CommentCard
                          key={item.id}
                          thesisId={thesisId}
                          item={item}
                          nomor={nomor}
                          active={item.id === activeId}
                          canClaimItem={canClaimItems && canClaim(item.status)}
                          canEditItem={canComment && item.status === "TERBUKA"}
                          onShow={() => showInText(item.id)}
                          onHover={setHoverId}
                          compact
                        />
                      ))}
                    </ul>
                  </section>
                ))}
                {visible.length === 0 && <p className="text-sm text-muted-foreground">Tidak ada komentar dengan status ini.</p>}
              </div>
            </>
          )}
        </div>
      </aside>
      {draft && (
        <CommentPanel
          key={`${draft.paragraphId}:${draft.kutipan}`}
          draft={draft}
          nomor={entries.length + 1}
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  );
}

function groupByBagian(entries: Entry[]) {
  const groups: { bagian: string; entries: Entry[] }[] = [];
  for (const entry of entries) {
    const last = groups.at(-1);
    if (last && last.bagian === entry.bagian) last.entries.push(entry);
    else groups.push({ bagian: entry.bagian, entries: [entry] });
  }
  return groups;
}

function CommentSummary({
  entries,
  visible,
  activeId,
  filter,
  onFilter,
  onStep,
}: {
  entries: Entry[];
  visible: Entry[];
  activeId: string | null;
  filter: Filter;
  onFilter: (filter: Filter) => void;
  onStep: (direction: 1 | -1) => void;
}) {
  const counts = { SEMUA: entries.length, TERBUKA: 0, DIKLAIM: 0, DITERIMA: 0, DITOLAK: 0 };
  for (const { item } of entries) counts[item.status]++;
  const position = visible.findIndex(({ item }) => item.id === activeId);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Komentar pembimbing</h2>
        <p className="text-xs text-muted-foreground tabular-nums">
          {counts.DITERIMA} dari {counts.SEMUA} selesai
        </p>
      </div>
      <div aria-hidden className="mt-2 flex h-2 overflow-hidden bg-muted">
        {(["DITERIMA", "DIKLAIM", "TERBUKA", "DITOLAK"] as const).map((status) => (
          <span key={status} className={REVISION_DOT[status]} style={{ width: `${(counts[status] / counts.SEMUA) * 100}%` }} />
        ))}
      </div>
      <div role="group" aria-label="Saring komentar menurut status" className="mt-3 flex flex-wrap gap-1.5">
        {FILTERS.filter((status) => status === "SEMUA" || counts[status] > 0).map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={filter === status}
            onClick={() => onFilter(status)}
            className="inline-flex h-7 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {status !== "SEMUA" && <span aria-hidden className={cn("size-2 rounded-full", REVISION_DOT[status])} />}
            {status === "SEMUA" ? "Semua" : REVISION_STATUS_LABEL[status]}
            <span className="tabular-nums opacity-70">{counts[status]}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <Button type="button" variant="outline" size="icon-sm" aria-label="Komentar sebelumnya (K)" onClick={() => onStep(-1)} disabled={visible.length === 0}>
          <ChevronUp aria-hidden />
        </Button>
        <Button type="button" variant="outline" size="icon-sm" aria-label="Komentar berikutnya (J)" onClick={() => onStep(1)} disabled={visible.length === 0}>
          <ChevronDown aria-hidden />
        </Button>
        <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {position >= 0 ? `Komentar ${position + 1} dari ${visible.length}` : `${visible.length} komentar`}
          <span className="hidden xl:inline"> · tombol J/K</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Peta letak komentar di seluruh naskah, diwarnai menurut status, dengan kotak yang
 * menandai bagian yang sedang terlihat. Bab yang paling banyak masalahnya langsung kelihatan.
 */
function CommentMap({
  articleRef,
  entries,
  activeId,
  onPick,
}: {
  articleRef: React.RefObject<HTMLElement | null>;
  entries: Entry[];
  activeId: string | null;
  onPick: (id: string) => void;
}) {
  const [ticks, setTicks] = useState<{ entry: Entry; top: number }[]>([]);
  const [view, setView] = useState({ top: 0, height: 0 });

  useLayoutEffect(() => {
    const article = articleRef.current;
    if (!article) return;
    const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
    function measureView() {
      const box = article!.getBoundingClientRect();
      setView({ top: clamp(-box.top / box.height), height: clamp(window.innerHeight / box.height) });
    }
    function measure() {
      const box = article!.getBoundingClientRect();
      setTicks(
        entries.flatMap((entry) => {
          const anchor = anchorOf(entry.item.id);
          if (!anchor || !article!.contains(anchor)) return [];
          return [{ entry, top: (anchor.getBoundingClientRect().top - box.top) / box.height }];
        }),
      );
      measureView();
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(article);
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measureView);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [articleRef, entries]);

  return (
    <nav aria-label="Peta komentar" className="sticky top-28 h-[calc(100vh-8rem)]">
      <div className="relative h-full w-3 rounded-full bg-muted">
        <div
          aria-hidden
          className="absolute -inset-x-0.5 rounded-full border border-foreground/20 bg-foreground/5"
          style={{ top: `${view.top * 100}%`, height: `${view.height * 100}%` }}
        />
        {ticks.map(({ entry: { item, nomor }, top }) => (
          <button
            key={item.id}
            type="button"
            title={`${nomor}. ${item.komentar}`}
            aria-label={`Komentar ${nomor}, ${REVISION_STATUS_LABEL[item.status]}`}
            onClick={() => onPick(item.id)}
            style={{ top: `calc(${top * 100}% - 3px)` }}
            className={cn(
              "absolute inset-x-0 h-1.5 rounded-full before:absolute before:-inset-1.5 hover:scale-x-150 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              REVISION_DOT[item.status],
              item.id === activeId && "h-2.5 ring-2 ring-foreground",
            )}
          />
        ))}
      </div>
    </nav>
  );
}

const ParagraphBlock = memo(function ParagraphBlock({
  thesisId,
  paragraph,
  kind,
  label,
  nomorById,
  shown,
  canComment,
  canClaimItems,
  activeId,
  onPick,
  onComment,
}: {
  thesisId: string;
  paragraph: Paragraph;
  kind: Kind;
  label: string | null;
  nomorById: Map<string, number>;
  shown: Set<string>;
  canComment: boolean;
  canClaimItems: boolean;
  activeId: string | null;
  onPick: (id: string) => void;
  onComment: (draft: Draft) => void;
}) {
  const { id, teks, items } = paragraph;
  const objek = parseObjek(teks);
  const statusOf = (ids: string[]) =>
    STATUS_URGENCY.find((status) => ids.some((itemId) => items.find((item) => item.id === itemId)?.status === status))!;
  const myActive = items.some((item) => item.id === activeId) ? activeId : null;

  let content;
  if (kind === "sisipan") {
    content = (
      <p
        id={`p-${id}`}
        data-paragraph-id={id}
        className="my-3 rounded-lg border border-dashed bg-muted px-4 py-3 font-sans text-sm text-muted-foreground"
      >
        {teks.slice(1, -1)} tidak ditampilkan
      </p>
    );
  } else if (objek) {
    content = (
      <div id={`p-${id}`} data-paragraph-id={id} className="scroll-mt-6">
        <ObjekView objek={objek} label={label} thesisId={thesisId} />
      </div>
    );
  } else {
    content = (
      <p id={`p-${id}`} data-paragraph-id={id} className={`scroll-mt-6 ${paragraphClass(kind)}`}>
        {commentPieces(teks, items).map((piece, i) => {
          const text = <Formatted text={piece.text} marks={piece.marks} />;
          const ids = piece.ids.filter((itemId) => shown.has(itemId));
          if (ids.length === 0) return <span key={i}>{text}</span>;
          const pins = piece.ends
            .filter((itemId) => shown.has(itemId))
            .map((itemId) => nomorById.get(itemId))
            .join(" ");
          const tone = REVISION_TONE[statusOf(ids)];
          return (
            <mark
              key={i}
              data-items={ids.join(" ")}
              data-pin={pins || undefined}
              onClick={() => {
                if (document.getSelection()?.isCollapsed !== false) onPick(ids.includes(myActive ?? "") ? myActive! : ids[0]);
              }}
              className={cn(
                "cursor-pointer rounded-[2px] text-inherit underline decoration-2 underline-offset-[5px] transition-colors",
                tone.mark,
                pins &&
                  `after:relative after:-top-[0.55em] after:ml-0.5 after:indent-0 after:inline-flex after:h-4 after:min-w-4 after:items-center after:justify-center after:rounded-full after:px-1 after:align-baseline after:font-sans after:text-[10px] after:leading-none after:font-semibold after:text-foreground after:not-italic after:ring-1 after:ring-inset after:content-[attr(data-pin)] ${tone.afterPin}`,
              )}
            >
              {text}
            </mark>
          );
        })}
      </p>
    );
  }

  return (
    <div className="relative" data-anchor={items.map((item) => item.id).join(" ") || undefined}>
      <MarginCommentCount count={items.length} />
      {content}

      {canComment && (
        <button
          type="button"
          onClick={() => onComment({ paragraphId: id, kutipan: plainText(teks).slice(0, KUTIPAN_MAX).trim() })}
          className="sr-only rounded-md font-sans text-sm font-medium text-primary focus:not-sr-only focus:mt-1 focus:inline-flex focus:items-center focus:gap-1 focus:px-1 focus:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <MessageSquarePlus aria-hidden className="size-4" />
          Komentari paragraf ini
        </button>
      )}

      {items.length > 0 && (
        <ul className="mt-2 mb-3 grid gap-2 text-left font-sans font-normal leading-normal indent-0 xl:hidden">
          {items
            .filter((item) => shown.has(item.id))
            .map((item) => (
              <CommentCard
                key={item.id}
                thesisId={thesisId}
                item={item}
                nomor={nomorById.get(item.id)!}
                active={item.id === activeId}
                canClaimItem={canClaimItems && canClaim(item.status)}
                canEditItem={canComment && item.status === "TERBUKA"}
              />
            ))}
        </ul>
      )}
    </div>
  );
});

/** Sejauh mana paragraf yang dikomentari sudah diubah sejak komentar dibuat atau terakhir dikembalikan. */
function Progress({ item }: { item: Item }) {
  const { sejak, status } = item;
  if (!sejak) return null;
  if (sejak.berubah === "format") {
    return (
      <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs font-medium">
        <GitCompareArrows aria-hidden className="size-3.5 text-status-diklaim" />
        Format huruf diubah sejak versi {sejak.nomor}, kata-katanya sama
      </p>
    );
  }
  if (sejak.berubah === "teks" && sejak.parts) {
    return (
      <details className="group mt-2 rounded-lg bg-muted/60 px-2.5 py-1.5">
        <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-medium">
          <GitCompareArrows aria-hidden className="size-3.5 text-status-diklaim" />
          Diubah sejak versi {sejak.nomor}
          <span className="ml-auto text-muted-foreground group-open:hidden">lihat</span>
        </summary>
        <p className="mt-1.5 font-draft text-sm leading-relaxed">
          <DiffText parts={sejak.parts} />
        </p>
      </details>
    );
  }
  if (status === "DITERIMA") return null;
  return (
    <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-warning-background px-2.5 py-1.5 text-xs font-medium">
      <CircleAlert aria-hidden className="size-3.5 text-status-terbuka" />
      {status === "DIKLAIM" ? `Diklaim, tetapi teksnya sama dengan versi ${sejak.nomor}` : `Belum diubah sejak versi ${sejak.nomor}`}
    </p>
  );
}

function CommentCard({
  thesisId,
  item,
  nomor,
  active,
  canClaimItem,
  canEditItem,
  onShow,
  onHover,
  compact,
  anchor,
}: {
  thesisId: string;
  item: Item;
  nomor: number;
  active: boolean;
  canClaimItem: boolean;
  canEditItem: boolean;
  onShow?: () => void;
  onHover?: (id: string | null) => void;
  compact?: boolean;
  /** Kartu yang menggantikan paragrafnya di naskah, untuk komentar pada paragraf yang dihapus. */
  anchor?: boolean;
}) {
  return (
    <li
      data-card={item.id}
      data-anchor={anchor ? item.id : undefined}
      onMouseEnter={onHover && (() => onHover(item.id))}
      onMouseLeave={onHover && (() => onHover(null))}
      onFocus={onHover && (() => onHover(item.id))}
      onBlur={onHover && (() => onHover(null))}
      className={cn(
        "scroll-mt-32 scroll-mb-4 border border-l-4 bg-card shadow-sm transition-shadow",
        REVISION_TONE[item.status].edge,
        compact ? "p-3 text-sm" : "p-4 text-base",
        active && "shadow-md ring-2 ring-foreground/70",
      )}
    >
      <div className="flex items-start gap-2.5">
        <CommentPin nomor={nomor} status={item.status} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="leading-snug font-medium">{item.komentar}</p>
          <p className={cn("mt-1.5 border-l-2 pl-2 font-draft text-muted-foreground italic", !active && "line-clamp-2")}>
            “{item.kutipan}”
          </p>
        </div>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <StatusBadge status={item.status} className="text-xs text-foreground" />
        <span>dari versi {item.versiDibuat}</span>
      </p>
      <Progress item={item} />
      {item.catatanKlaim && (
        <p className="mt-2 text-sm">
          <span className="font-semibold">Catatan mahasiswa:</span> {item.catatanKlaim}
        </p>
      )}
      {item.catatanDosen && (
        <p className="mt-2 text-sm">
          <span className="font-semibold">Catatan pembimbing:</span> {item.catatanDosen}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {onShow && (
          <button
            type="button"
            onClick={onShow}
            className="rounded-md font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Tunjukkan di naskah
          </button>
        )}
        <Link
          href={`/skripsi/${thesisId}/revisi/${item.id}`}
          className="rounded-md font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Riwayat
        </Link>
      </div>
      {canClaimItem && <ClaimForm itemId={item.id} />}
      {canEditItem && <CommentEditor itemId={item.id} komentar={item.komentar} />}
    </li>
  );
}

function ClaimForm({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Kartu yang sama ada di panel samping dan di bawah paragraf, jadi id tidak boleh dari itemId saja.
  const fieldId = useId();

  async function submit(_error: string, formData: FormData) {
    const result = await claimItem({ itemId, catatan: String(formData.get("catatan") ?? "") });
    if (!result.ok) return result.error;
    router.refresh();
    return "";
  }
  const [error, action, pending] = useActionState(submit, "");

  if (!open) {
    return (
      <Button type="button" variant="outline" className="mt-3" onClick={() => setOpen(true)}>
        Tandai sudah diperbaiki
      </Button>
    );
  }

  return (
    <form action={action} className="mt-3 grid gap-2">
      <Label htmlFor={fieldId}>Catatan untuk dosen (opsional)</Label>
      <Textarea
        id={fieldId}
        name="catatan"
        maxLength={1000}
        placeholder="Contoh: jumlah responden ditambahkan di kalimat kedua"
      />
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Kirim klaim selesai"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Batal
        </Button>
      </div>
    </form>
  );
}

function CommentPanel({ draft, nomor, onClose }: { draft: Draft; nomor: number; onClose: () => void }) {
  const router = useRouter();
  const field = useRef<HTMLTextAreaElement>(null);

  async function submit(_error: string, formData: FormData) {
    const result = await addComment({
      paragraphId: draft.paragraphId,
      kutipan: draft.kutipan,
      komentar: String(formData.get("komentar") ?? ""),
    });
    if (!result.ok) return result.error;
    document.getSelection()?.removeAllRanges();
    onClose();
    router.refresh();
    return "";
  }
  const [error, action, pending] = useActionState(submit, "");

  function addNote(note: string) {
    const element = field.current;
    if (!element) return;
    element.value = element.value.trim() ? `${element.value.trimEnd()} ${note}` : note;
    element.focus();
  }

  return (
    <form
      action={action}
      aria-label="Komentar revisi"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-card px-4 py-4 shadow-[0_-4px_16px_rgb(15_23_42/0.08)]"
    >
      <div className="mx-auto grid max-w-3xl gap-3">
        <div className="flex items-start gap-2.5">
          <CommentPin nomor={nomor} status="TERBUKA" className="mt-0.5" />
          <p className="line-clamp-2 text-sm">
            <span className="font-semibold">Komentar baru untuk:</span> <q className="font-draft">{draft.kutipan}</q>
          </p>
        </div>
        <Label htmlFor="komentar" className="sr-only">
          Komentar revisi
        </Label>
        <Textarea
          ref={field}
          id="komentar"
          name="komentar"
          required
          maxLength={2000}
          placeholder="Tulis apa yang perlu diperbaiki mahasiswa"
        />
        <div role="group" aria-label="Catatan cepat" className="flex flex-wrap gap-1.5">
          {QUICK_NOTES.map((note) => (
            <button
              key={note}
              type="button"
              onClick={() => addNote(note)}
              className="rounded-sm border px-2.5 py-1 text-xs hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {note}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Menyimpan..." : "Kirim komentar"}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Batal
          </Button>
        </div>
      </div>
    </form>
  );
}
