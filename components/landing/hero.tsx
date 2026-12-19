import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { KomaIntip } from "@/components/koma/koma-intip";
import { Button } from "@/components/ui/button";
import { Typewriter } from "./typewriter";

const PHRASES = [
  "bukan seluruh skripsi.",
  "bukan puluhan halaman lagi.",
  "bukan semua bab dari awal.",
] as const;

/** Potongan demo muncul satu per satu, berurutan sesuai `step`. */
function Step({ step, className, children }: { step: number; className?: string; children: ReactNode }) {
  return (
    <span
      className={`animate-in fill-mode-backwards fade-in duration-500 motion-reduce:animate-none ${className ?? ""}`}
      style={{ "--tw-animation-delay": `${500 + step * 500}ms` } as CSSProperties}
    >
      {children}
    </span>
  );
}

/** Gaya track changes: yang dihapus dicoret tinta merah, yang ditambah digarisbawahi. */
function Removed({ step, children }: { step: number; children: string }) {
  return (
    <Step step={step}>
      <del className="text-ink-red decoration-ink-red decoration-2">{children}</del>
    </Step>
  );
}

function Added({ step, children }: { step: number; children: string }) {
  return (
    <Step step={step}>
      <ins className="text-primary decoration-primary decoration-2 underline-offset-3">{children}</ins>
    </Step>
  );
}

function SkripsiPage() {
  return (
    <figure className="kertas relative mx-auto w-full max-w-[34rem]">
      {/* Tumpukan lembar dan pembatas bab di belakang halaman yang sedang dibaca. */}
      <span aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rotate-2 bg-[#efe6d4] shadow-lg dark:bg-[#2b2621]" />
      <span aria-hidden className="absolute inset-0 -translate-x-1 translate-y-2 -rotate-1 bg-[#f7f0e1] shadow-md dark:bg-[#26211c]" />
      <span aria-hidden className="absolute top-24 -right-5 flex flex-col gap-2">
        <span className="h-14 w-7 rounded-r-md bg-tab-1 shadow" />
        <span className="h-14 w-7 rounded-r-md bg-tab-2 shadow" />
        <span className="h-14 w-7 rounded-r-md bg-tab-3 shadow" />
      </span>
      <KomaIntip arah="bawah" teks="Halo! Aku Koma." className="right-4 bottom-full sm:right-10 sm:[--k:7.5rem]" />
      <div className="relative bg-card px-6 pt-8 pb-14 font-skripsi text-[15px] leading-[1.75] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.65)] sm:px-10 sm:pr-44">
        {/* Batas area komentar, seperti panel markup di Word. */}
        <span aria-hidden className="absolute inset-y-0 right-40 hidden border-l border-dashed border-border sm:block" />
        <p className="text-right text-sm">23</p>
        <p className="text-center font-bold">BAB III</p>
        <p className="text-center font-bold">METODE PENELITIAN</p>
        <p className="mt-5 font-bold">3.2 Teknik Pengumpulan Data</p>

        <p className="relative text-justify indent-8">
          Data dikumpulkan melalui wawancara dan observasi terhadap{" "}
          <Removed step={1}>beberapa</Removed> <Added step={2}>12</Added> pemilik usaha
          kecil <Added step={3}>selama 4 minggu</Added> di Kecamatan Lohbener.
          {/* Catatan dosen di margin kanan pada layar lebar, di bawah paragraf pada layar kecil. */}
          <span className="mt-3 block indent-0 text-left font-draft text-sm leading-snug text-ink-red italic sm:absolute sm:top-1 sm:-right-40 sm:mt-0 sm:w-36">
            Sebutkan jumlah responden dan lamanya.
            <span className="mt-1 block font-sans text-xs not-italic text-muted-foreground">Catatan dosen, versi 4</span>
          </span>
        </p>
        <p className="mt-1 text-justify indent-8 text-muted-foreground">
          Wawancara dilakukan secara semi-terstruktur agar pemilik usaha dapat
          menjelaskan cara mereka mencatat stok sehari-hari.
        </p>
      </div>

      <Step step={4} className="absolute right-4 bottom-4 block zoom-in-150 sm:right-8 sm:bottom-6">
        <span className="block -rotate-6 rounded-md border-[3px] border-double border-status-diterima px-3 py-1 text-center font-sans text-status-diterima">
          <span className="block text-sm font-bold tracking-[0.2em]">DITERIMA</span>
          <span className="block text-[11px] font-medium">Versi 5 · 14 Des 2026</span>
        </span>
      </Step>
      <figcaption className="sr-only">
        Contoh revisi di ReVisit: kata “beberapa” diganti “12” dan ditambah “selama 4 minggu”
        sesuai catatan dosen, lalu perbaikannya diterima.
      </figcaption>
    </figure>
  );
}

export function Hero() {
  return (
    <section className="sampul">
      <div className="wadah grid items-center gap-14 pt-12 pb-20 lg:grid-cols-[1fr_1.05fr] lg:pt-20 lg:pb-28">
      <div>
        <h1 className="font-draft text-[2.9rem] leading-[1.03] font-semibold tracking-[-0.03em] sm:text-[4.4rem]">
          Tinjau yang berubah,{" "}
          <span className="block text-foil italic">
            <Typewriter phrases={PHRASES} />
          </span>
        </h1>
        <p className="mt-6 max-w-[34rem] text-muted-foreground sm:text-lg">
          ReVisit memasangkan setiap paragraf dengan versi sebelumnya. Dosen
          langsung melihat apa yang diperbaiki, dan catatan revisi ikut
          berpindah ke versi baru tanpa hilang.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button asChild size="lg">
            <Link href="/beranda" prefetch={false}>
              Masuk
            </Link>
          </Button>
          <Link
            href="#coba"
            className="group inline-flex items-center gap-1.5 rounded-sm font-medium underline decoration-border underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Coba ubah satu kalimat
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </Link>
        </div>
        <p className="mt-10 border-t pt-5 text-sm text-muted-foreground">
          Berangkat dari wawancara tiga alumni: Kedokteran, Akuntansi, dan Teknik Kimia.
        </p>
      </div>

      <SkripsiPage />
      </div>
    </section>
  );
}
