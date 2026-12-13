import type { PracticeResult } from "@/lib/generated/prisma/enums";

export const BOXES = [1, 2, 3] as const;

/** Jeda sebelum kartu muncul lagi, per kotak. Kotak 1 langsung siap diulang. */
const INTERVAL_DAYS: Record<number, number> = { 1: 0, 2: 1, 3: 3 };

export function nextReview(kotak: number, hasil: PracticeResult, now: Date) {
  const next = hasil === "BISA" ? Math.min(kotak + 1, 3) : hasil === "BELUM" ? 1 : kotak;
  return { kotak: next, jadwalUlang: new Date(now.getTime() + INTERVAL_DAYS[next] * 86_400_000) };
}
