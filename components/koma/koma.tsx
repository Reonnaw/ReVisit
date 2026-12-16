"use client";

import { cn } from "cn";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type Ekspresi, KomaDuduk } from "./koma-art";

const DENGKURAN = ["Prrr.", "Prrr... di belakang telinga juga.", "Sudah, nanti aku ketiduran.", "Satu elusan lagi."];
const TIDUR_SETELAH = 45_000;
const ELUS_SELAMA = 2_500;

/** Koma yang bisa dielus: matanya mengikuti kursor, dan dia tertidur kalau halaman lama tidak disentuh. */
export function Koma({ teks, senang = false, children }: { teks: string; senang?: boolean; children?: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null);
  const [tidur, setTidur] = useState(false);
  const [elusan, setElusan] = useState(0);
  const [dielus, setDielus] = useState(false);

  useEffect(() => {
    let timer = setTimeout(() => setTidur(true), TIDUR_SETELAH);
    function bangun() {
      clearTimeout(timer);
      setTidur(false);
      timer = setTimeout(() => setTidur(true), TIDUR_SETELAH);
    }
    // Arah mata ditulis ke CSS langsung, supaya gerakan kursor tidak merender ulang komponen.
    function lirik(event: PointerEvent) {
      bangun();
      const element = button.current;
      if (!element) return;
      const box = element.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 3);
      const jarak = Math.max(Math.hypot(dx, dy), 60);
      element.style.setProperty("--mata-x", `${(dx / jarak) * 4}px`);
      element.style.setProperty("--mata-y", `${(dy / jarak) * 3}px`);
    }
    window.addEventListener("pointermove", lirik, { passive: true });
    window.addEventListener("keydown", bangun);
    window.addEventListener("scroll", bangun, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", lirik);
      window.removeEventListener("keydown", bangun);
      window.removeEventListener("scroll", bangun);
    };
  }, []);

  useEffect(() => {
    if (!dielus) return;
    const timer = setTimeout(() => setDielus(false), ELUS_SELAMA);
    return () => clearTimeout(timer);
  }, [dielus, elusan]);

  const ekspresi: Ekspresi = dielus ? "senang" : tidur ? "tidur" : senang ? "senang" : "biasa";
  const ucapan = dielus ? DENGKURAN[(elusan - 1) % DENGKURAN.length] : tidur ? "Zzz..." : teks;

  return (
    <div className="flex items-end gap-3">
      <div className="min-w-0 pb-3 text-right">
        <p aria-live={dielus ? "polite" : "off"} className="font-draft text-lg leading-snug italic text-balance">
          {ucapan}
        </p>
        {children}
      </div>
      <button
        ref={button}
        type="button"
        aria-label="Elus Koma, kucing ReVisit"
        onClick={() => {
          setTidur(false);
          setElusan((count) => count + 1);
          setDielus(true);
        }}
        className={cn(
          "shrink-0 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          dielus && "koma-dielus",
          tidur && "koma-tidur",
        )}
      >
        <KomaDuduk ekspresi={ekspresi} className="block h-24 w-auto sm:h-28" />
      </button>
    </div>
  );
}
