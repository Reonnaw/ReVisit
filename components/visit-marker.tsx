"use client";

import { useEffect } from "react";
import { useStored, writeStored } from "@/lib/use-stored";

// shortcut: kunjungan diingat per browser, pindahkan ke database jika harus sama di semua perangkat.
const visitKey = (userId: string, thesisId: string) => `dilihat:${userId}:${thesisId}`;

/** Mencatat bahwa skripsi ini baru saja dibuka. */
export function MarkVisited({ userId, thesisId }: { userId: string; thesisId: string }) {
  useEffect(() => writeStored(visitKey(userId, thesisId), String(Date.now())), [userId, thesisId]);
  return null;
}

/** Tanda "Baru" jika ada kegiatan pihak lain (`at`, milidetik) setelah kunjungan terakhir. */
export function NewMark({ userId, thesisId, at, label }: { userId: string; thesisId: string; at: number; label: string }) {
  const visited = useStored(visitKey(userId, thesisId));
  if (visited === undefined || Number(visited) >= at) return null;
  return <span className="font-draft text-base font-semibold text-ink-red italic">{label}</span>;
}
