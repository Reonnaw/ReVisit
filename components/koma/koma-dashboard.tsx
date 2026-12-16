"use client";

import type { Suasana } from "@/lib/koma/sapaan";
import { Koma } from "./koma";
import { PanggilKoma, SembunyikanKoma, useKomaSembunyi } from "./koma-pilihan";
import { KomaTebak } from "./koma-tebak";

/** Koma di atas lembar skripsi pada dashboard mahasiswa. */
export function KomaDashboard({ suasana, teks, bisaMain }: { suasana: Suasana; teks: string; bisaMain: boolean }) {
  if (useKomaSembunyi()) return <PanggilKoma />;

  return (
    <Koma teks={teks} senang={suasana === "senang"}>
      <div className="mt-2 flex flex-wrap justify-end gap-1">
        {bisaMain && <KomaTebak />}
        <SembunyikanKoma />
      </div>
    </Koma>
  );
}
