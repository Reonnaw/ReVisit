"use client";

import { cn } from "cn";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type Ekspresi, KomaDuduk } from "./koma-art";
import { arahkanMata } from "./mata";

const DENGKURAN = ["Prrr.", "Prrr... di belakang telinga juga.", "Sudah, nanti aku ketiduran.", "Satu elusan lagi."];
const TIDUR_SETELAH = 45_000;
const ELUS_SELAMA = 2_500;

/**
 * Koma yang bisa dielus: matanya mengikuti kursor, dia tertidur kalau halaman lama tidak
 * disentuh, dan menutup mata selama pengguna mengisi kata sandi.
 */
export function Koma({
  teks,
  senang = false,
  kecil = false,
  children,
}: {
  teks: string;
  senang?: boolean;
  kecil?: boolean;
  children?: ReactNode;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [tidur, setTidur] = useState(false);
  const [elusan, setElusan] = useState(0);
  const [dielus, setDielus] = useState(false);
  const [tutupMata, setTutupMata] = useState(false);

  useEffect(() => {
    let timer = setTimeout(() => setTidur(true), TIDUR_SETELAH);
    function bangun() {
      clearTimeout(timer);
      setTidur(false);
      timer = setTimeout(() => setTidur(true), TIDUR_SETELAH);
    }
    function lirik(event: PointerEvent) {
      bangun();
      if (button.current) arahkanMata(button.current, event);
    }
    const cekSandi = () => setTutupMata(document.activeElement?.matches("input[type=password]") ?? false);
    // Saat focusout, elemen berikutnya belum aktif; focusin menyusul jika fokus pindah ke isian lain.
    const bukaMata = () => setTutupMata(false);
    window.addEventListener("focusin", cekSandi);
    window.addEventListener("focusout", bukaMata);
    window.addEventListener("pointermove", lirik, { passive: true });
    window.addEventListener("keydown", bangun);
    window.addEventListener("scroll", bangun, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focusin", cekSandi);
      window.removeEventListener("focusout", bukaMata);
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

  const ekspresi: Ekspresi = dielus ? "senang" : tidur || tutupMata ? "tidur" : senang ? "senang" : "biasa";
  const ucapan = dielus
    ? DENGKURAN[(elusan - 1) % DENGKURAN.length]
    : tutupMata
      ? "Aku tutup mata dulu."
      : tidur
        ? "Zzz..."
        : teks;

  return (
    <div className="flex items-end gap-3">
      <div className={cn("min-w-0 text-right", kecil ? "pb-1.5" : "pb-3")}>
        <p
          aria-live={dielus ? "polite" : "off"}
          className={cn("font-draft leading-snug text-balance italic", kecil ? "text-base text-muted-foreground" : "text-lg")}
        >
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
        <KomaDuduk ekspresi={ekspresi} className={cn("block w-auto", kecil ? "h-16" : "h-24 sm:h-28")} />
      </button>
    </div>
  );
}
