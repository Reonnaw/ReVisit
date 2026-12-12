import type { RevisionStatus } from "@/lib/generated/prisma/enums";

/** Item yang masih menunggu perbaikan mahasiswa. DITOLAK berarti dosen meminta perbaikan lagi. */
export const CLAIMABLE_STATUSES = ["TERBUKA", "DITOLAK"] as const satisfies RevisionStatus[];

export function canClaim(status: RevisionStatus) {
  return (CLAIMABLE_STATUSES as readonly RevisionStatus[]).includes(status);
}
