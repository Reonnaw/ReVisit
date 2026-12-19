import type { Metadata } from "next";
import Link from "next/link";
import { Brand, LogoMark } from "@/components/brand";
import { KomaHalaman } from "@/components/koma/koma-halaman";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent } from "@/components/ui/card";
import { isDemoMode } from "@/lib/demo";
import { DemoForm } from "./demo-form";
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
        <h1 className="mt-8 font-draft text-5xl leading-tight font-semibold tracking-[-0.025em]">
          <span className="stabilo">Masuk ke akunmu</span>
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
        {isDemoMode() && <DemoForm />}
        <Link
          href="/panduan"
          className="mt-6 inline-block rounded-sm text-sm text-muted-foreground underline decoration-border underline-offset-4 outline-none hover:text-foreground hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Belum pernah memakai ReVisit? Baca panduan
        </Link>
      </div>

      {/* Hiasan: sampul hardcover skripsi. */}
      <figure aria-hidden className="relative mx-auto hidden aspect-[3/4] w-full max-w-md lg:block">
        <span className="absolute inset-y-2 left-4 -right-2.5 bg-[repeating-linear-gradient(90deg,#fffaf0_0_1px,#d9ccb3_1px_3px)]" />
        <div className="sampul absolute inset-0 flex flex-col items-center rounded-r-md px-12 py-16 text-center foil-frame shadow-[0_40px_70px_-30px_rgb(15_59_56/0.9)]">
          <p className="text-lg font-semibold tracking-[0.3em] text-foil">SKRIPSI</p>
          <p className="mt-10 font-draft text-3xl leading-tight font-semibold text-balance">
            Dari <span className="ink-strike text-muted-foreground">draf pertama</span>{" "}
            <span className="text-foil italic">versi ke sekian</span> sampai ACC
          </p>
          <LogoMark className="my-auto size-24 text-foil" />
          <p className="text-sm text-muted-foreground">Diajukan sedikit demi sedikit,</p>
          <p className="text-sm text-muted-foreground">direvisi sampai selesai.</p>
        </div>
      </figure>
    </main>
  );
}
