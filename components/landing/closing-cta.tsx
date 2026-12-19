import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Reveal } from "./reveal";

/** Penutup berbentuk sampul hardcover, lengkap dengan tepi halaman di sisi kanan dan bawahnya. */
export function ClosingCta() {
  return (
    <div className="wadah pt-4 pb-10 sm:pt-8">
      <Reveal className="relative">
        <span aria-hidden className="absolute inset-y-2 left-4 -right-2 bg-[repeating-linear-gradient(90deg,#fffaf0_0_1px,#d9ccb3_1px_3px)]" />
        <div className="sampul relative rounded-r-md px-8 py-20 text-center foil-frame shadow-[0_30px_60px_-28px_rgb(15_59_56/0.9)] sm:px-16 sm:py-28">
          <h2 className="mx-auto max-w-3xl font-draft text-4xl leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-6xl">
            Bimbingan berikutnya, mulai dari{" "}
            <del aria-hidden className="ink-strike whitespace-nowrap text-muted-foreground no-underline">
              halaman satu
            </del>{" "}
            <span className="relative inline-block text-foil italic">
              yang berubah.
              <svg
                aria-hidden
                viewBox="0 0 200 20"
                preserveAspectRatio="none"
                className="ink-swoosh absolute inset-x-0 -bottom-3 h-4 w-full text-ink-red"
              >
                <path
                  d="M3 12 C 50 5, 120 3, 197 8 M24 17 C 80 12, 140 11, 184 14"
                  pathLength={1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </span>
          </h2>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/beranda" prefetch={false}>
                Masuk
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/panduan">Baca panduan</Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
