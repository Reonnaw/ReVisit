import Link from "next/link";
import { Brand } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <Brand />
      <h1 className="mt-6 text-2xl font-bold tracking-tight">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-muted-foreground">
        Alamatnya salah, atau kamu tidak punya akses ke halaman ini.
      </p>
      <Link href="/" className="mt-6 font-medium text-primary hover:underline">
        Kembali ke beranda
      </Link>
    </main>
  );
}
