import { cn } from "cn";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { REVISION_STATUS_LABEL } from "@/lib/labels";

// Warna status dipakai untuk titik saja; teksnya tetap gelap agar kontrasnya lolos AA.
const DOT: Record<RevisionStatus, string> = {
  TERBUKA: "bg-status-terbuka",
  DIKLAIM: "bg-status-diklaim",
  DITERIMA: "bg-status-diterima",
  DITOLAK: "bg-status-ditolak",
};

export function StatusBadge({ status, className }: { status: RevisionStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm font-medium", className)}>
      <span aria-hidden className={cn("size-2.5 rounded-full", DOT[status])} />
      {REVISION_STATUS_LABEL[status]}
    </span>
  );
}
