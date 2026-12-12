import type { RevisionStatus, ThesisStatus, VersionSource } from "@/lib/generated/prisma/enums";

export const THESIS_STATUS_LABEL: Record<ThesisStatus, string> = {
  BIMBINGAN: "Dalam bimbingan",
  ACC_SEMPRO: "ACC sempro",
  ACC_SIDANG: "ACC sidang",
};

export function formatTanggal(date: Date): string {
  return date.toLocaleDateString("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
}

export const VERSION_SOURCE_LABEL: Record<VersionSource, string> = {
  UPLOAD: "Impor .docx",
  EDITOR: "Editor",
};

export function formatWaktu(date: Date): string {
  return date.toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
}

export function babLabel(bab: number): string {
  return bab === 0 ? "Di luar bab" : `Bab ${bab}`;
}

export const REVISION_STATUS_LABEL: Record<RevisionStatus, string> = {
  TERBUKA: "Terbuka",
  DIKLAIM: "Diklaim selesai",
  DITERIMA: "Diterima",
  DITOLAK: "Belum sesuai",
};
