"use client";

import { Check, RotateCcw, TriangleAlert, Unlink, WandSparkles } from "lucide-react";
import { useState } from "react";
import { DiffText } from "@/components/diff-text";
import { Button } from "@/components/ui/button";
import { cobaRevisi, type HasilCoba } from "@/lib/landing/coba";
import { SectionHeading } from "./section-heading";

const LAMA = "Data dikumpulkan melalui wawancara dan observasi terhadap beberapa pemilik usaha kecil.";
const CONTOH = "Data dikumpulkan melalui wawancara dan observasi terhadap 12 pemilik usaha kecil selama 4 minggu.";

const PUTUSAN: Record<HasilCoba["jenis"], { Icon: typeof Check; judul: string; teks: string; warna: string }> = {
  sama: {
    Icon: TriangleAlert,
    judul: "Klaim kosong",
    teks: "Teksnya sama persis. Kalau kamu bilang “sudah direvisi”, dosen melihat peringatan ini.",
    warna: "bg-warning",
  },
  dikenali: {
    Icon: Check,
    judul: "Paragraf dikenali",
    teks: "Masih paragraf yang sama, jadi catatan dosen ikut pindah ke versi 2.",
    warna: "bg-status-diterima",
  },
  baru: {
    Icon: Unlink,
    judul: "Dianggap paragraf baru",
    teks: "Kata yang sama kurang dari 60%. Catatan dosen ditandai terlepas, bukan hilang.",
    warna: "bg-status-diklaim",
  },
  dihapus: {
    Icon: Unlink,
    judul: "Paragraf dihapus",
    teks: "Dosen melihat paragraf ini dicoret seluruhnya, dan catatannya ditandai terlepas.",
    warna: "bg-status-ditolak",
  },
};

/** Peraga yang bisa diketik langsung; hitungannya memakai kode pencocokan yang sama dengan aplikasi. */
export function CobaSendiri() {
  const [teks, setTeks] = useState(LAMA);
  const { jenis, persen, parts } = cobaRevisi(LAMA, teks);
  const { Icon, judul, teks: penjelasan, warna } = PUTUSAN[jenis];

  return (
    <section id="coba" aria-labelledby="coba-judul" className="wadah py-16 sm:py-24">
      <SectionHeading id="coba-judul" title="Ubah satu kalimat, lihat yang dilihat dosen.">
        Tidak perlu akun. Ketik di kertas sebelah kiri, hasilnya dihitung langsung di browsermu.
      </SectionHeading>

      <div className="mt-12 grid gap-8 lg:grid-cols-2 lg:gap-10">
        <div className="relative sheet klip px-6 pt-9 pb-6 sm:px-8">
          <p className="font-draft text-lg leading-snug text-ink-red italic">
            Sebutkan jumlah responden dan lamanya.
            <span className="ml-2 font-sans text-xs text-muted-foreground not-italic">Catatan dosen di versi 1</span>
          </p>
          <label htmlFor="coba-teks" className="mt-5 block text-sm font-semibold">
            Paragrafmu di versi 2
          </label>
          <textarea
            id="coba-teks"
            value={teks}
            onChange={(event) => setTeks(event.target.value)}
            maxLength={400}
            rows={5}
            spellCheck={false}
            className="mt-2 w-full resize-none border-0 border-l-2 border-border bg-transparent pl-4 font-skripsi text-lg leading-8 outline-none focus:border-primary"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" onClick={() => setTeks(CONTOH)}>
              <WandSparkles aria-hidden />
              Isi contoh perbaikan
            </Button>
            <Button type="button" variant="outline" onClick={() => setTeks(LAMA)} disabled={teks === LAMA}>
              <RotateCcw aria-hidden />
              Ulangi
            </Button>
          </div>
        </div>

        <div className="sampul flex flex-col px-6 py-7 shadow-[0_24px_50px_-24px_rgb(15_59_56/0.8)] sm:px-8">
          <p className="font-draft text-xl font-semibold">Di layar dosen</p>
          <p className="kertas mt-4 bg-card p-5 font-draft text-lg leading-relaxed">
            <DiffText parts={parts} />
          </p>
          <div aria-live="polite" className="mt-6 flex gap-3">
            <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-[#14211f] ${warna}`}>
              <Icon aria-hidden className="size-4" />
            </span>
            <div>
              <p className="font-semibold">{judul}</p>
              <p className="mt-1 text-sm text-muted-foreground">{penjelasan}</p>
            </div>
          </div>
          <div className="mt-auto pt-7">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Kemiripan kata dengan versi 1</span>
              <span className="font-semibold tabular-nums">{persen}%</span>
            </div>
            <div aria-hidden className="relative mt-2 h-3 bg-muted">
              <div className="h-full bg-primary motion-safe:transition-[width] motion-safe:duration-300" style={{ width: `${persen}%` }} />
              <span className="absolute -inset-y-1 left-[60%] border-l-2 border-dashed border-foreground" />
            </div>
            <p aria-hidden className="mt-1.5 ml-[60%] w-fit -translate-x-1/2 text-xs text-muted-foreground">batas 60%</p>
          </div>
        </div>
      </div>
    </section>
  );
}
