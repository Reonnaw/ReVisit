import { FileText, MessageSquareText, TriangleAlert } from "lucide-react";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const problems = [
  {
    icon: FileText,
    title: "Dosen membaca ulang seluruh dokumen",
    text: "Draf baru datang sebagai file utuh. Untuk menemukan satu kalimat yang diperbaiki, dosen menelusuri puluhan halaman lagi.",
  },
  {
    icon: MessageSquareText,
    title: "Catatan revisi tercecer",
    text: "Komentar tersebar di chat, email, dan kertas coretan. Saat versi berganti, tidak jelas catatan mana yang sudah ditangani.",
  },
  {
    icon: TriangleAlert,
    title: "Klaim “sudah direvisi” sulit dicek",
    text: "Mahasiswa merasa sudah memperbaiki, padahal paragrafnya tidak berubah. Keduanya baru sadar di pertemuan berikutnya.",
  },
];

export function Problem() {
  return (
    <section aria-labelledby="masalah" className="border-t py-16 sm:py-24">
      <SectionHeading id="masalah" eyebrow="Masalahnya" title="Revisi skripsi sering tersendat di hal yang sama.">
        Bimbingan bukan lambat karena isinya sulit, tetapi karena waktu habis
        untuk mencari apa yang berubah.
      </SectionHeading>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {problems.map(({ icon: Icon, title, text }, i) => (
          <Reveal key={title} delay={i * 120} className="rounded-xl border bg-card p-6">
            <Icon aria-hidden className="size-6 text-destructive" />
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-2 text-muted-foreground">{text}</p>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-10 rounded-xl bg-primary px-6 py-8 text-primary-foreground sm:px-10">
        <p className="text-xl font-semibold text-balance sm:text-2xl">
          ReVisit menjawab ketiganya dengan satu ide: setiap paragraf punya riwayat.
        </p>
        <p className="mt-2 text-primary-foreground/85">
          Paragraf versi baru dipasangkan dengan versi lamanya, sehingga perubahan,
          catatan dosen, dan status revisinya selalu terlihat di tempat yang sama.
        </p>
      </Reveal>
    </section>
  );
}
