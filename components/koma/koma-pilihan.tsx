"use client";

import { Button } from "@/components/ui/button";
import { useStored, writeStored } from "@/lib/use-stored";

const KEY = "koma";

/** Pilihan menyembunyikan Koma berlaku di semua halaman dan diingat di browser ini. */
export function useKomaSembunyi() {
  return useStored(KEY) === "sembunyi";
}

export function PanggilKoma() {
  return (
    <Button type="button" variant="ghost" size="sm" className="mb-2 text-muted-foreground" onClick={() => writeStored(KEY, "tampil")}>
      Panggil Koma
    </Button>
  );
}

export function SembunyikanKoma() {
  return (
    <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => writeStored(KEY, "sembunyi")}>
      Sembunyikan Koma
    </Button>
  );
}
