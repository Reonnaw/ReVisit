"use client";

import { Button } from "@/components/ui/button";
import type { Suasana } from "@/lib/koma/sapaan";
import { useStored, writeStored } from "@/lib/use-stored";
import { Koma } from "./koma";

const KEY = "koma";

/** Koma di atas lembar skripsi pada dashboard. Pilihan menyembunyikannya diingat di browser ini. */
export function KomaDashboard({ suasana, teks }: { suasana: Suasana; teks: string }) {
  const pilihan = useStored(KEY);
  if (pilihan === undefined) return null;
  if (pilihan === "sembunyi") {
    return (
      <Button type="button" variant="ghost" size="sm" className="mb-2 text-muted-foreground" onClick={() => writeStored(KEY, "tampil")}>
        Panggil Koma
      </Button>
    );
  }

  return (
    <Koma teks={teks} senang={suasana === "senang"}>
      <div className="mt-2 flex flex-wrap justify-end gap-1">
        <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => writeStored(KEY, "sembunyi")}>
          Sembunyikan
        </Button>
      </div>
    </Koma>
  );
}
