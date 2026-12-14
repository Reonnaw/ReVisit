import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Reveal } from "./reveal";

export function ClosingCta() {
  return (
    <Reveal className="rounded-2xl bg-foreground px-6 py-12 text-center text-background sm:px-12 sm:py-16">
      <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        Bimbingan berikutnya, mulai dari yang berubah.
      </h2>
      <p className="mx-auto mt-4 max-w-xl text-background/75">
        Masuk dengan akun dari admin prodi, atau baca panduan singkat untuk
        mahasiswa, dosen, dan admin.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/beranda" prefetch={false}>
            Masuk
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background">
          <Link href="/panduan">Baca panduan</Link>
        </Button>
      </div>
    </Reveal>
  );
}
