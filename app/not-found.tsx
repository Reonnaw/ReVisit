import Link from "next/link";
import { Brand } from "@/components/brand";
import { KomaHalaman } from "@/components/koma/koma-halaman";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10">
      <Brand />
      <h1 className="mt-8 font-draft text-4xl leading-tight font-semibold tracking-[-0.02em]">
        <span className="stabilo">Halaman tidak ditemukan</span>
      </h1>
      <p className="mt-3 text-muted-foreground">
        Alamatnya salah, atau kamu tidak punya akses ke halaman ini.
      </p>
      <KomaHalaman
        besar
        teks="Sudah kucari sampai ke bawah kertas. Halaman ini tidak ada di daftar isi."
        className="mt-6 border-b-2 border-foreground/80 pr-4 pl-10"
      />
      <Link
        href="/"
        className="mt-8 self-start rounded-sm font-medium underline decoration-border underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Kembali ke beranda
      </Link>
    </main>
  );
}
