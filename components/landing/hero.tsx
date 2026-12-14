import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Typewriter } from "./typewriter";

const PHRASES = [
  "bukan seluruh skripsi.",
  "bukan delapan puluh halaman.",
  "bukan menebak dari Bab 1.",
] as const;

/** Potongan demo muncul satu per satu, berurutan sesuai `step`. */
function Step({ step, children }: { step: number; children: ReactNode }) {
  return (
    <span
      className="inline-block animate-in fill-mode-backwards fade-in slide-in-from-bottom-1 duration-500 motion-reduce:animate-none"
      style={{ "--tw-animation-delay": `${400 + step * 450}ms` } as CSSProperties}
    >
      {children}
    </span>
  );
}

function Added({ step, children }: { step: number; children: string }) {
  return (
    <Step step={step}>
      <ins className="rounded-sm bg-diff-added px-0.5 text-diff-added-foreground no-underline">
        {children}
      </ins>
    </Step>
  );
}

function Removed({ step, children }: { step: number; children: string }) {
  return (
    <Step step={step}>
      <del className="rounded-sm bg-diff-removed px-0.5 text-diff-removed-foreground">
        {children}
      </del>
    </Step>
  );
}

export function Hero() {
  return (
    <section className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-20">
      <div>
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">
          Bimbingan skripsi berbasis versi
        </p>
        <h1 className="mt-4 text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl lg:text-6xl">
          Tinjau yang berubah,{" "}
          <span className="block text-primary">
            <Typewriter phrases={PHRASES} />
          </span>
        </h1>
        <p className="mt-6 max-w-prose text-muted-foreground sm:text-lg">
          ReVisit memasangkan setiap paragraf dengan versi sebelumnya. Dosen
          langsung melihat apa yang diperbaiki, dan catatan revisi ikut
          berpindah ke versi baru tanpa hilang.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/beranda" prefetch={false}>
              Masuk
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="#cara-kerja">Lihat cara kerjanya</Link>
          </Button>
        </div>
      </div>

      <figure className="rounded-xl border bg-card p-5 shadow-sm sm:p-7">
        <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>Bab 3, paragraf 2</span>
          <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium">Versi 4 → Versi 5</span>
        </figcaption>
        <p className="mt-4 rounded-lg border border-warning/40 bg-warning-background px-4 py-3 text-sm">
          <span className="font-semibold">Catatan dosen di versi 4:</span> Sebutkan
          jumlah responden dan lama pengumpulan data.
        </p>
        <p className="mt-5 font-draft text-lg leading-relaxed">
          Data dikumpulkan melalui wawancara dan observasi terhadap{" "}
          <Removed step={1}>beberapa</Removed> <Added step={2}>12</Added> pemilik
          usaha kecil <Added step={3}>selama 4 minggu</Added>.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
          <Step step={4}>
            <span className="text-muted-foreground">Diklaim selesai oleh mahasiswa</span>
          </Step>
          <Step step={5}>
            <StatusBadge status="DITERIMA" />
          </Step>
        </div>
      </figure>
    </section>
  );
}
