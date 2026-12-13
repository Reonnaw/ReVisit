"use client";

import { MessageSquarePlus } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PLACEHOLDER } from "@/lib/docx/placeholder";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { babLabel } from "@/lib/labels";
import { highlightSegments } from "@/lib/revision/highlight";
import { canClaim } from "@/lib/revision/status";
import { addComment, claimItem } from "./actions";

type Item = {
  id: string;
  kutipan: string;
  komentar: string;
  status: RevisionStatus;
  catatanKlaim: string | null;
  catatanDosen: string | null;
};
type Paragraph = { id: string; teks: string; items: Item[] };
type Group = { bab: number; paragraphs: Paragraph[] };
type Draft = { paragraphId: string; kutipan: string };

const placeholders = new Set<string>(Object.values(PLACEHOLDER));

function paragraphOf(node: Node | null) {
  const element = node instanceof Element ? node : node?.parentElement;
  return element?.closest<HTMLElement>("[data-paragraph-id]") ?? null;
}

export function DraftArticle({
  groups,
  orphanItems,
  canComment,
  canClaimItems,
}: {
  groups: Group[];
  orphanItems: Item[];
  canComment: boolean;
  canClaimItems: boolean;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);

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

  return (
    <div className={draft ? "pb-80" : undefined}>
      {orphanItems.length > 0 && (
        <section aria-labelledby="orphan-heading" className="mx-auto mt-8 max-w-[70ch]">
          <h2 id="orphan-heading" className="font-semibold">
            Komentar pada paragraf yang sudah dihapus
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Paragrafnya tidak ada lagi di versi ini. Jika penghapusan itu memang perbaikannya, tandai sudah diperbaiki.
          </p>
          <ul className="mt-3 grid gap-2">
            {orphanItems.map((item) => (
              <ItemCard key={item.id} item={item} canClaimItem={canClaimItems && canClaim(item.status)} />
            ))}
          </ul>
        </section>
      )}
      <article className="mx-auto mt-8 max-w-[70ch] font-draft text-lg leading-relaxed">
        {groups.map(({ bab, paragraphs }, index) => (
          <section key={`${bab}-${index}`} className="mb-10">
            <h2 className="mb-4 font-sans text-sm font-semibold text-muted-foreground">{babLabel(bab)}</h2>
            {paragraphs.map((paragraph) => (
              <ParagraphBlock
                key={paragraph.id}
                paragraph={paragraph}
                canComment={canComment}
                canClaimItems={canClaimItems}
                onCommentParagraph={() => setDraft({ paragraphId: paragraph.id, kutipan: paragraph.teks })}
              />
            ))}
          </section>
        ))}
      </article>
      {draft && (
        <CommentPanel key={`${draft.paragraphId}:${draft.kutipan}`} draft={draft} onClose={() => setDraft(null)} />
      )}
    </div>
  );
}

function ParagraphBlock({
  paragraph,
  canComment,
  canClaimItems,
  onCommentParagraph,
}: {
  paragraph: Paragraph;
  canComment: boolean;
  canClaimItems: boolean;
  onCommentParagraph: () => void;
}) {
  const { id, teks, items } = paragraph;

  return (
    <div className="mb-4">
      {placeholders.has(teks) ? (
        <p
          id={`p-${id}`}
          data-paragraph-id={id}
          className="rounded-lg border border-dashed bg-muted px-4 py-3 font-sans text-sm text-muted-foreground"
        >
          {teks.slice(1, -1)} tidak ditampilkan
        </p>
      ) : (
        <p id={`p-${id}`} data-paragraph-id={id}>
          {highlightSegments(teks, items.map((item) => item.kutipan)).map((segment, i) =>
            segment.marked ? (
              <mark key={i} className="rounded-sm bg-selected text-foreground underline decoration-brand decoration-2 underline-offset-4">
                {segment.text}
              </mark>
            ) : (
              segment.text
            ),
          )}
        </p>
      )}

      {canComment && (
        <button
          type="button"
          onClick={onCommentParagraph}
          className="sr-only rounded-md font-sans text-sm font-medium text-primary focus:not-sr-only focus:mt-1 focus:inline-flex focus:items-center focus:gap-1 focus:px-1 focus:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <MessageSquarePlus aria-hidden className="size-4" />
          Komentari paragraf ini
        </button>
      )}

      {items.length > 0 && (
        <ul className="mt-3 grid gap-2 font-sans">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} canClaimItem={canClaimItems && canClaim(item.status)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ItemCard({ item, canClaimItem }: { item: Item; canClaimItem: boolean }) {
  const { thesisId } = useParams<{ thesisId: string }>();
  return (
    <li className="rounded-xl border bg-card p-4 text-base shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={item.status} />
        <Link
          href={`/skripsi/${thesisId}/revisi/${item.id}`}
          className="rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Lihat riwayat
        </Link>
      </div>
      <p className="mt-2">{item.komentar}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Kutipan: <q>{item.kutipan}</q>
      </p>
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
      {canClaimItem && <ClaimForm itemId={item.id} />}
    </li>
  );
}

function ClaimForm({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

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
      <Label htmlFor={`catatan-${itemId}`}>Catatan untuk dosen (opsional)</Label>
      <Textarea
        id={`catatan-${itemId}`}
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

function CommentPanel({ draft, onClose }: { draft: Draft; onClose: () => void }) {
  const router = useRouter();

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

  return (
    <form
      action={action}
      aria-label="Komentar revisi"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-card px-4 py-4 shadow-[0_-4px_16px_rgb(15_23_42/0.08)]"
    >
      <div className="mx-auto grid max-w-3xl gap-3">
        <p className="line-clamp-2 text-sm">
          <span className="font-semibold">Kutipan:</span> <q className="font-draft">{draft.kutipan}</q>
        </p>
        <Label htmlFor="komentar" className="sr-only">
          Komentar revisi
        </Label>
        <Textarea
          id="komentar"
          name="komentar"
          required
          maxLength={2000}
          placeholder="Tulis apa yang perlu diperbaiki mahasiswa"
        />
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
