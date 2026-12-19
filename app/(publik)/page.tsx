import { KomaIntip } from "@/components/koma/koma-intip";
import { ClosingCta } from "@/components/landing/closing-cta";
import { CobaSendiri } from "@/components/landing/coba-sendiri";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { NamaFile } from "@/components/landing/nama-file";
import { Problem } from "@/components/landing/problem";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <NamaFile />
      {/* Koma mengintip dari sisi yang berganti-ganti, di ruang kosong atas tiap bagian. */}
      <div className="relative">
        <KomaIntip arah="kiri" teks="Pst, yang dicoret itu masalah lama." className="top-0 left-[calc(50%-50vw)] sm:top-1 [--k:4.25rem] sm:[--k:5.5rem]" />
        <Problem />
      </div>
      <CobaSendiri />
      <div className="relative">
        <KomaIntip arah="kanan" teks="Empat langkah saja, kok." className="top-0 right-[calc(50%-50vw)] sm:top-1 [--k:4.25rem] sm:[--k:5.5rem]" />
        <HowItWorks />
      </div>
      <div className="relative">
        <KomaIntip arah="atas" teks="Dari atas sini kelihatan semua fiturnya." className="top-px right-2 sm:right-16 [--k:4.25rem] sm:[--k:7rem]" />
        <Features />
      </div>
      <Faq />
      <ClosingCta />
    </>
  );
}
