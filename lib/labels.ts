import type { ThesisStatus } from "@/lib/generated/prisma/enums";

export const THESIS_STATUS_LABEL: Record<ThesisStatus, string> = {
  BIMBINGAN: "Dalam bimbingan",
  ACC_SEMPRO: "ACC sempro",
  ACC_SIDANG: "ACC sidang",
};

export function formatTanggal(date: Date): string {
  return date.toLocaleDateString("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
}
