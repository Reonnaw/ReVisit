"use client";

import { cn } from "cn";
import { usePathname } from "next/navigation";
import { kalimatHalaman } from "@/lib/koma/sapaan";
import { Koma } from "./koma";
import { KomaDuduk } from "./koma-art";
import { PanggilKoma, SembunyikanKoma, useKomaSembunyi } from "./koma-pilihan";

/**
 * Koma duduk di dalam alur halaman, dengan kalimat sesuai halamannya. Yang mengintip
 * dari tepi layar ada di koma-intip.tsx.
 */
export function KomaHalaman({
  teks,
  besar = false,
  className,
}: {
  /** Menggantikan kalimat bawaan halaman. */
  teks?: string;
  besar?: boolean;
  className?: string;
}) {
  const bawaan = kalimatHalaman(usePathname());
  const kalimat = teks ?? bawaan;
  const sembunyi = useKomaSembunyi();
  if (!kalimat || sembunyi) return null;

  return (
    <div className={cn("flex justify-end print:hidden", className)}>
      <Koma teks={kalimat} kecil={!besar} />
    </div>
  );
}

/** Tombol sembunyikan atau panggil Koma di ujung halaman dashboard. */
export function TombolKoma() {
  const sembunyi = useKomaSembunyi();
  // Dashboard mahasiswa punya tombolnya sendiri di samping Koma.
  if (!kalimatHalaman(usePathname())) return null;
  return <div className="mt-12 flex justify-end print:hidden">{sembunyi ? <PanggilKoma /> : <SembunyikanKoma />}</div>;
}

/** Koma mungil yang diam di bilah status editor, supaya tidak mengganggu saat menulis. */
export function KomaEditor() {
  if (useKomaSembunyi()) return null;
  return <KomaDuduk ekspresi="biasa" className="h-6 w-auto [&_.koma-ekor]:animate-none!" />;
}
