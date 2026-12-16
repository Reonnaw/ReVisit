"use client";

import { Button } from "@/components/ui/button";
import type { Suasana } from "@/lib/koma/sapaan";
import { useStored, writeStored } from "@/lib/use-stored";
import { Koma } from "./koma";
import { KomaTebak } from "./koma-tebak";

const KEY = "koma";

/** Koma di atas lembar skripsi pada dashboard. Pilihan menyembunyikannya diingat di browser ini. */
export function KomaDashboard({ suasana, teks, bisaMain }: { suasana: Suasana; teks: string; bisaMain: boolean }) {
  if (useStored(KEY) === "sembunyi") {
    return (
      <Button type="button" variant="ghost" size="sm" className="mb-2 text-muted-foreground" onClick={() => writeStored(KEY, "tampil")}>
        Panggil Koma
      </Button>
    );
  }

  return (
    <Koma teks={teks} senang={suasana === "senang"}>
      <div className="mt-2 flex flex-wrap justify-end gap-1">
        {bisaMain && <KomaTebak />}
        <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => writeStored(KEY, "sembunyi")}>
          Sembunyikan
        </Button>
      </div>
    </Koma>
  );
}
