"use client";

import { cn } from "cn";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { kalimatHalaman } from "@/lib/koma/sapaan";
import { KomaMengintip } from "./koma-art";
import { useKomaSembunyi } from "./koma-pilihan";
import { arahkanMata } from "./mata";

/** Sisi tempat Koma muncul: dari balik tepi atas, bawah, kiri, atau kanan. */
type Arah = "atas" | "bawah" | "kiri" | "kanan";

// --k adalah lebar kepala Koma; di sisi kiri dan kanan gambarnya rebah, jadi lebar dan tingginya bertukar.
const TEGAK = "h-[calc(var(--k)*0.825)] w-(--k)";
const REBAH = "h-(--k) w-[calc(var(--k)*0.825)]";
const SISI: Record<Arah, { putar: number; kotak: string; gambar: string; ngumpet: string; balon: string }> = {
  atas: { putar: 180, kotak: TEGAK, gambar: "rotate-180", ngumpet: "-translate-y-full", balon: "top-1 right-full mr-2" },
  bawah: { putar: 0, kotak: TEGAK, gambar: "", ngumpet: "translate-y-full", balon: "right-full bottom-2 mr-2" },
  kiri: { putar: 90, kotak: REBAH, gambar: "rotate-90", ngumpet: "-translate-x-full", balon: "top-1 left-full ml-2" },
  kanan: { putar: -90, kotak: REBAH, gambar: "-rotate-90", ngumpet: "translate-x-full", balon: "top-1 right-full mr-2" },
};
const BICARA_SELAMA = 7_000;
const NGUMPET_SELAMA = 800;

/**
 * Koma mengintip dari balik tepi saat bagiannya terlihat di layar. Kalau diklik dia
 * ngumpet sebentar, lalu muncul lagi. Letaknya ditentukan lewat `className`.
 */
export function KomaIntip({ arah, teks, className }: { arah: Arah; teks: string; className?: string }) {
  const kotak = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [muncul, setMuncul] = useState(false);
  const [bicara, setBicara] = useState(false);
  const [cilukba, setCilukba] = useState(false);
  const sembunyi = useKomaSembunyi();
  const { putar, ...sisi } = SISI[arah];

  useEffect(() => {
    const element = kotak.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        clearTimeout(timer.current);
        setMuncul(isIntersecting);
        setBicara(isIntersecting);
        setCilukba(false);
        if (isIntersecting) timer.current = setTimeout(() => setBicara(false), BICARA_SELAMA);
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(element);
    const lirik = (event: PointerEvent) => arahkanMata(element, event, putar);
    window.addEventListener("pointermove", lirik, { passive: true });
    return () => {
      clearTimeout(timer.current);
      observer.disconnect();
      window.removeEventListener("pointermove", lirik);
    };
  }, [putar, sembunyi]);

  function ngumpet() {
    clearTimeout(timer.current);
    setMuncul(false);
    setBicara(false);
    timer.current = setTimeout(() => {
      setMuncul(true);
      setBicara(true);
      setCilukba(true);
      timer.current = setTimeout(() => {
        setBicara(false);
        setCilukba(false);
      }, BICARA_SELAMA / 2);
    }, NGUMPET_SELAMA);
  }

  if (sembunyi) return null;

  return (
    <div className={cn("pointer-events-none absolute z-10 [--k:3.5rem] sm:[--k:4.25rem] print:hidden", className)}>
      <div ref={kotak} className={cn("relative overflow-hidden", sisi.kotak)}>
        <button
          type="button"
          aria-label="Main cilukba dengan Koma"
          onClick={ngumpet}
          className={cn(
            "pointer-events-auto absolute inset-0 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset motion-safe:transition-[translate] motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.34,1.3,0.64,1)]",
            !muncul && sisi.ngumpet,
          )}
        >
          <KomaMengintip
            ekspresi={cilukba ? "senang" : "biasa"}
            className={cn("absolute top-1/2 left-1/2 w-(--k) -translate-1/2", sisi.gambar)}
          />
        </button>
      </div>
      {/* Satu baris saja, supaya muat di ruang kosong atas halaman dan tidak menutupi judul atau form. */}
      <p
        aria-hidden={!bicara}
        className={cn(
          "absolute sheet px-2 py-1 font-draft text-xs whitespace-nowrap italic sm:px-3 sm:text-base motion-safe:transition-opacity motion-safe:delay-300 motion-safe:duration-300",
          sisi.balon,
          !bicara && "opacity-0",
        )}
      >
        {cilukba ? "Cilukba!" : teks}
      </p>
    </div>
  );
}

// Di bawah lebar ini tidak ada ruang kosong di kiri dan kanan isi, jadi Koma selalu dari atas.
const LAYAR_LEBAR = "(min-width: 80rem)";
const GILIRAN: { arah: Arah; letak: string }[] = [
  { arah: "atas", letak: "top-0 right-4 sm:right-8" },
  { arah: "kanan", letak: "top-0 right-0" },
  { arah: "kiri", letak: "top-0 left-0" },
];

function langgananLayar(onChange: () => void) {
  const media = window.matchMedia(LAYAR_LEBAR);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** Koma yang muncul dari sisi berbeda setiap kali pindah halaman: atas, kanan, lalu kiri. */
export function KomaPindah({ teks, className }: { teks?: string; className?: string }) {
  const pathname = usePathname();
  const lebar = useSyncExternalStore(langgananLayar, () => window.matchMedia(LAYAR_LEBAR).matches, () => false);
  const [kunjungan, setKunjungan] = useState({ pathname, ke: 0 });
  if (kunjungan.pathname !== pathname) setKunjungan({ pathname, ke: kunjungan.ke + 1 });

  const kalimat = kalimatHalaman(pathname);
  // Beranda menaruh Koma di tiap bagiannya sendiri.
  if (!kalimat || pathname === "/") return null;
  const { arah, letak } = GILIRAN[lebar ? kunjungan.ke % GILIRAN.length : 0];
  return <KomaIntip key={pathname} arah={arah} teks={teks ?? kalimat} className={cn(letak, className)} />;
}
