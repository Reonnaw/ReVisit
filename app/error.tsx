"use client";

import Link from "next/link";
import { Brand } from "@/components/brand";
import { KomaHalaman } from "@/components/koma/koma-halaman";
import { Button } from "@/components/ui/button";

export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10">
      <Brand />
      <h1 className="mt-8 font-draft text-4xl leading-tight font-semibold tracking-[-0.02em]"><span className="stabilo">Terjadi kesalahan</span></h1>
      <p className="mt-3 text-muted-foreground">
        Halaman ini gagal dimuat. Perubahan yang sudah tersimpan tidak hilang. Coba muat ulang, atau kembali ke beranda.
      </p>
      {error.digest && <p className="mt-2 text-xs text-muted-foreground">Kode kesalahan: {error.digest}</p>}
      <KomaHalaman besar teks="Kertasnya tersangkut. Bukan aku yang menduduki." className="mt-6 border-b-2 border-foreground/80 pr-4 pl-10" />
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Coba lagi</Button>
        <Button asChild variant="outline">
          <Link href="/">Kembali ke beranda</Link>
        </Button>
      </div>
    </main>
  );
}
