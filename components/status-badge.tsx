import { cn } from "cn";
import type { RevisionStatus, SessionStatus } from "@/lib/generated/prisma/enums";
import { REVISION_STATUS_LABEL, SESSION_STATUS_LABEL } from "@/lib/labels";

// Warna status dipakai untuk titik saja; teksnya tetap gelap agar kontrasnya lolos AA.
export const REVISION_DOT: Record<RevisionStatus, string> = {
  TERBUKA: "bg-status-terbuka",
  DIKLAIM: "bg-status-diklaim",
  DITERIMA: "bg-status-diterima",
  DITOLAK: "bg-status-ditolak",
};

/**
 * Warna komentar menurut status: sorotan di naskah, nomor komentar, dan garis kartu.
 * Nomor memakai teks gelap di atas warna pudar supaya tetap terbaca.
 */
export const REVISION_TONE: Record<RevisionStatus, { mark: string; active: string; pin: string; afterPin: string; edge: string }> = {
  TERBUKA: {
    mark: "bg-status-terbuka/15 decoration-status-terbuka",
    active: "bg-status-terbuka/35",
    pin: "bg-status-terbuka/15 ring-status-terbuka",
    afterPin: "after:bg-status-terbuka/15 after:ring-status-terbuka",
    edge: "border-l-status-terbuka",
  },
  DIKLAIM: {
    mark: "bg-status-diklaim/15 decoration-status-diklaim",
    active: "bg-status-diklaim/35",
    pin: "bg-status-diklaim/15 ring-status-diklaim",
    afterPin: "after:bg-status-diklaim/15 after:ring-status-diklaim",
    edge: "border-l-status-diklaim",
  },
  DITERIMA: {
    mark: "bg-status-diterima/10 decoration-status-diterima/60",
    active: "bg-status-diterima/30",
    pin: "bg-status-diterima/15 ring-status-diterima",
    afterPin: "after:bg-status-diterima/15 after:ring-status-diterima",
    edge: "border-l-status-diterima",
  },
  DITOLAK: {
    mark: "bg-status-ditolak/15 decoration-status-ditolak",
    active: "bg-status-ditolak/35",
    pin: "bg-status-ditolak/15 ring-status-ditolak",
    afterPin: "after:bg-status-ditolak/15 after:ring-status-ditolak",
    edge: "border-l-status-ditolak",
  },
};

/** Urutan yang paling perlu dilihat lebih dulu, untuk sorotan yang ditumpuki beberapa komentar. */
export const STATUS_URGENCY: RevisionStatus[] = ["DITOLAK", "TERBUKA", "DIKLAIM", "DITERIMA"];

/** Nomor komentar yang sama di naskah dan di kartunya. */
export function CommentPin({ nomor, status, className }: { nomor: number; status: RevisionStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 font-sans text-xs font-semibold tabular-nums ring-1 ring-inset",
        REVISION_TONE[status].pin,
        className,
      )}
    >
      {nomor}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: RevisionStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm font-medium", className)}>
      <span aria-hidden className={cn("size-2.5 rounded-full", REVISION_DOT[status])} />
      {REVISION_STATUS_LABEL[status]}
    </span>
  );
}

const SESSION_DOT: Record<SessionStatus, string> = {
  DIAJUKAN: "bg-status-terbuka",
  DISETUJUI: "bg-status-diklaim",
  SELESAI: "bg-status-diterima",
  DIBATALKAN: "bg-muted-foreground",
};

export function SessionStatusBadge({ status }: { status: SessionStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <span aria-hidden className={cn("size-2.5 rounded-full", SESSION_DOT[status])} />
      {SESSION_STATUS_LABEL[status]}
    </span>
  );
}
