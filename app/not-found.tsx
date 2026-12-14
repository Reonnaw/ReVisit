import Link from "next/link";
import { Brand } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10">
      <Brand />
      <h1 className="mt-8 font-draft text-4xl leading-tight font-semibold tracking-[-0.02em]">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 text-muted-foreground">
        Alamatnya salah, atau kamu tidak punya akses ke halaman ini.
      </p>
      <p className="mt-4 font-draft text-ink-red italic">Halaman ini tidak ada di daftar isi.</p>
      <Link
        href="/"
        className="mt-8 self-start rounded-sm font-medium underline decoration-border underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Kembali ke beranda
      </Link>
    </main>
  );
}
