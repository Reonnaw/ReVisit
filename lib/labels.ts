import type {
  CardSource,
  RevisionAction,
  RevisionStatus,
  SessionStatus,
  ThesisStatus,
  VersionSource,
} from "@/lib/generated/prisma/enums";

export const THESIS_STATUS_LABEL: Record<ThesisStatus, string> = {
  BIMBINGAN: "Dalam bimbingan",
  ACC_SEMPRO: "ACC sempro",
  ACC_SIDANG: "ACC sidang",
};

export function formatTanggal(date: Date): string {
  return date.toLocaleDateString("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
}

const RELATIF = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });

/** "3 hari yang lalu", "kemarin", "2 jam yang lalu". */
export function formatRelatif(date: Date, now = new Date()): string {
  const menit = Math.round((date.getTime() - now.getTime()) / 60_000);
  if (Math.abs(menit) < 60) return RELATIF.format(menit, "minute");
  if (Math.abs(menit) < 1440) return RELATIF.format(Math.round(menit / 60), "hour");
  return RELATIF.format(Math.round(menit / 1440), "day");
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

const ROMAN: [number, string][] = [
  [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function toRoman(value: number): string {
  let rest = value;
  let result = "";
  for (const [amount, symbol] of ROMAN) {
    while (rest >= amount) {
      result += symbol;
      rest -= amount;
    }
  }
  return result;
}

/** Judul bab seperti di naskah skripsi: "BAB IV". Judul asli bab tidak disimpan saat impor. */
export function babHeading(bab: number): string {
  return bab === 0 ? "DI LUAR BAB" : `BAB ${toRoman(bab)}`;
}

/** Mengelompokkan paragraf berurutan per bab; "di luar bab" bisa muncul di awal dan di akhir. */
export function groupByBab<T extends { bab: number }>(paragraphs: T[]) {
  const groups: { bab: number; items: T[] }[] = [];
  for (const paragraph of paragraphs) {
    const last = groups.at(-1);
    if (last?.bab === paragraph.bab) last.items.push(paragraph);
    else groups.push({ bab: paragraph.bab, items: [paragraph] });
  }
  return groups;
}

export const REVISION_STATUS_LABEL: Record<RevisionStatus, string> = {
  TERBUKA: "Terbuka",
  DIKLAIM: "Diklaim selesai",
  DITERIMA: "Diterima",
  DITOLAK: "Belum sesuai",
};

export const REVISION_ACTION_LABEL: Record<RevisionAction, string> = {
  DIBUAT: "Komentar dibuat",
  DIKLAIM: "Diklaim selesai",
  DITERIMA: "Perbaikan diterima",
  DITOLAK: "Dikembalikan, belum sesuai",
};

export const SESSION_STATUS_LABEL: Record<SessionStatus, string> = {
  DIAJUKAN: "Menunggu persetujuan",
  DISETUJUI: "Disetujui",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};

export const CARD_SOURCE_LABEL: Record<CardSource, string> = {
  REVISI: "Dari komentar revisi",
  BANK: "Bank pertanyaan",
  ISIAN: "Isian",
  AI: "Pertanyaan AI",
};

/** Tanggal kolom @db.Date (tengah malam UTC) tanpa bergeser hari. */
export function formatTanggalSaja(date: Date): string {
  return date.toLocaleDateString("id-ID", { dateStyle: "full", timeZone: "UTC" });
}
