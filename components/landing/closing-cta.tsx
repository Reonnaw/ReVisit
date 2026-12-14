import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Reveal } from "./reveal";

export function ClosingCta() {
  return (
    <Reveal className="border-t pt-16 pb-8 text-center sm:pt-24">
      <h2 className="mx-auto max-w-3xl font-draft text-4xl leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-5xl">
        Bimbingan berikutnya, mulai dari <span className="italic">yang berubah.</span>
      </h2>
      <p className="mx-auto mt-5 max-w-xl text-muted-foreground sm:text-lg">
        Masuk dengan akun dari admin prodi, atau baca panduan singkat untuk
        mahasiswa, dosen, dan admin.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <Button asChild size="lg">
          <Link href="/beranda" prefetch={false}>
            Masuk
          </Link>
        </Button>
        <Link
          href="/panduan"
          className="group inline-flex items-center gap-1.5 rounded-sm font-medium underline decoration-border underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Baca panduan
          <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </Link>
      </div>
    </Reveal>
  );
}
