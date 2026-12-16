import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { KomaHalaman } from "@/components/koma/koma-halaman";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1fr] lg:gap-16">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between">
          <Brand />
          <ThemeToggle />
        </div>
        <h1 className="mt-8 font-draft text-4xl leading-tight font-semibold tracking-[-0.02em]">
          Masuk ke akunmu
        </h1>
        <p className="mt-3 mb-6 text-muted-foreground">
          Akun dibuat oleh admin prodi. Hubungi admin jika belum punya.
        </p>
        <KomaHalaman className="pr-3" />
        <Card>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
        <Link
          href="/panduan"
          className="mt-6 inline-block rounded-sm text-sm text-muted-foreground underline decoration-border underline-offset-4 outline-none hover:text-foreground hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Belum pernah memakai ReVisit? Baca panduan
        </Link>
      </div>

      {/* Hiasan: selembar halaman skripsi dengan catatan dosen, sama seperti di beranda. */}
      <figure aria-hidden className="relative mx-auto hidden w-full max-w-sm -rotate-1 lg:block">
        <div className="bg-card px-8 pt-8 pb-12 font-skripsi text-[15px] leading-[1.75] shadow-[0_1px_2px_rgb(68_52_20/0.08),0_18px_40px_-18px_rgb(68_52_20/0.35)]">
          <p className="text-right text-sm">1</p>
          <p className="text-center font-bold">BAB I</p>
          <p className="text-center font-bold">PENDAHULUAN</p>
          <p className="mt-5 font-bold">1.1 Latar Belakang</p>
          <p className="text-justify indent-8">
            Bimbingan skripsi <del className="text-ink-red decoration-ink-red decoration-2">sering</del>{" "}
            <ins className="text-primary decoration-primary decoration-2 underline-offset-3">kini</ins> berjalan
            lebih cepat ketika dosen cukup meninjau bagian yang berubah.
          </p>
          <p className="mt-6 font-draft text-sm leading-snug text-ink-red italic">
            Bagus, lanjutkan ke 1.2.
          </p>
        </div>
      </figure>
    </main>
  );
}
