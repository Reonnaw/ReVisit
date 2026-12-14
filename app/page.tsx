import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Problem } from "@/components/landing/problem";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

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
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        <Hero />
        <Problem />
        <HowItWorks />

        <section className="grid gap-8 border-t pt-10 md:grid-cols-3">
          {roles.map(({ title, text }) => (
            <div key={title}>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
