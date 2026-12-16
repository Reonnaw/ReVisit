"use client";

import { cn } from "cn";
import { usePathname } from "next/navigation";
import { kalimatHalaman } from "@/lib/koma/sapaan";
import { Koma } from "./koma";
import { KomaDuduk } from "./koma-art";
import { PanggilKoma, SembunyikanKoma, useKomaSembunyi } from "./koma-pilihan";

/**
 * Koma kecil sebagai pemanis di ujung halaman, dengan kalimat sesuai halamannya.
 * Selalu di dalam alur halaman, tidak pernah melayang di atas isi.
 */
export function KomaHalaman({
  teks,
  besar = false,
  tombol = false,
  className,
}: {
  /** Menggantikan kalimat bawaan halaman. */
  teks?: string;
  besar?: boolean;
  /** Menampilkan tombol sembunyikan dan panggil. */
  tombol?: boolean;
  className?: string;
}) {
  const bawaan = kalimatHalaman(usePathname());
  const kalimat = teks ?? bawaan;
  const sembunyi = useKomaSembunyi();
  if (!kalimat || (sembunyi && !tombol)) return null;

  return (
    <div className={cn("flex justify-end print:hidden", className)}>
      {sembunyi ? (
        <PanggilKoma />
      ) : (
        <Koma teks={kalimat} kecil={!besar}>
          {tombol && <SembunyikanKoma />}
        </Koma>
      )}
    </div>
  );
}

/** Koma mungil yang diam di bilah status editor, supaya tidak mengganggu saat menulis. */
export function KomaEditor() {
  if (useKomaSembunyi()) return null;
  return <KomaDuduk ekspresi="biasa" className="h-6 w-auto [&_.koma-ekor]:animate-none!" />;
}
