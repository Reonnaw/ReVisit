"use client";

import { useCallback, useSyncExternalStore } from "react";

const CHANGED = "revisit:stored";

export function writeStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Penyimpanan diblokir browser: pilihan hanya tidak diingat.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Nilai localStorage; null jika belum ada, undefined saat render server. */
export function useStored(key: string) {
  const read = useCallback(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);
  return useSyncExternalStore<string | null | undefined>(subscribe, read, () => undefined);
}
