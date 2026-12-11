import Link from "next/link";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

function Added({ children }: { children: string }) {
  return (
    <ins className="rounded-sm bg-diff-added px-0.5 text-diff-added-foreground no-underline">
      {children}
    </ins>
  );
}

function Removed({ children }: { children: string }) {
  return (
    <del className="rounded-sm bg-diff-removed px-0.5 text-diff-removed-foreground">
      {children}
    </del>
  );
}

const roles = [
  {
    title: "Untuk mahasiswa",
    text: "Kirim draf Word atau tulis langsung di browser. Setiap simpanan menjadi versi baru, dan komentar dosen tetap menempel pada paragrafnya.",
  },
  {
    title: "Untuk dosen pembimbing",
    text: "Buka daftar perubahan, bandingkan paragraf lama dan baru, lalu terima atau kembalikan. Revisi yang diklaim selesai tanpa perubahan akan ditandai.",
  },
  {
    title: "Menjelang sempro",
    text: "Setelah ACC, skripsi dan catatan revisinya menjadi bahan latihan tanya jawab.",
  },
];

export default function LandingPage() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center px-4 py-5 sm:px-6">
        <Brand />
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:py-20">
          <div>
            <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
              Tinjau yang berubah, bukan seluruh skripsi.
            </h1>
            <p className="mt-5 max-w-prose text-muted-foreground sm:text-lg">
              ReVisit memasangkan setiap paragraf dengan versi sebelumnya,
              sehingga dosen langsung melihat apa yang sudah diperbaiki
              mahasiswa.
            </p>
            <Button asChild size="lg" className="mt-8">
              <Link href="/beranda" prefetch={false}>
                Masuk
              </Link>
            </Button>
          </div>

          <figure className="rounded-xl border bg-card p-5 shadow-sm sm:p-7">
            <figcaption className="text-sm text-muted-foreground">
              Contoh tampilan perubahan, Bab 3
            </figcaption>
            <p className="mt-4 font-draft text-lg leading-relaxed">
              Data dikumpulkan melalui wawancara dan observasi terhadap{" "}
              <Removed>beberapa</Removed> <Added>12</Added> pemilik usaha kecil{" "}
              <Added>selama 4 minggu</Added>.
            </p>
            <p className="mt-5 border-t pt-4 text-sm">
              <span className="font-semibold">Komentar dosen:</span> Sebutkan
              jumlah responden dan lama pengumpulan data.
            </p>
          </figure>
        </section>

        <section className="grid gap-8 border-t pt-10 md:grid-cols-3">
          {roles.map(({ title, text }) => (
            <div key={title}>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
