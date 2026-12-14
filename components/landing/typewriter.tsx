"use client";

import { useEffect, useState } from "react";
import { nextTyping, type TypingState } from "@/lib/landing/typewriter";

/**
 * Teks yang diketik dan dihapus bergantian. Render awal menampilkan kalimat
 * pertama utuh, sehingga tanpa JavaScript atau dengan reduced motion teksnya
 * tetap terbaca. Pembaca layar hanya mendengar kalimat pertama sekali.
 */
export function Typewriter({ phrases }: { phrases: readonly string[] }) {
  const [state, setState] = useState<TypingState>({
    phrase: 0,
    length: phrases[0].length,
    deleting: false,
  });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { state: next, delay } = nextTyping(state, phrases);
    const timer = setTimeout(() => setState(next), delay);
    return () => clearTimeout(timer);
  }, [state, phrases]);

  const longest = phrases.reduce((a, b) => (b.length > a.length ? b : a));

  return (
    <>
      <span className="sr-only">{phrases[0]}</span>
      {/* Kalimat terpanjang dirender tak terlihat di sel yang sama agar judul tidak melompat. */}
      <span aria-hidden className="inline-grid">
        <span className="invisible col-start-1 row-start-1">{longest}</span>
        <span className="col-start-1 row-start-1">
          {/* Saat dihapus, kalimat dicoret tinta merah seperti koreksi dosen. */}
          <span className={state.deleting ? "text-ink-red line-through decoration-2" : undefined}>
            {phrases[state.phrase].slice(0, state.length)}
          </span>
          {/* Inline biasa, bukan inline-block, agar kursor tidak turun sendirian ke baris baru. */}
          <span className="ml-0.5 animate-caret-blink border-l-[0.08em] border-current motion-reduce:animate-none" />
        </span>
      </span>
    </>
  );
}
