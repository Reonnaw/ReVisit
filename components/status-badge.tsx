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
