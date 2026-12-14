import { ArrowRight } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const steps = [
  {
    title: "Kirim draf",
    text: "Unggah file Word (.docx, maks. 10 MB) atau tulis langsung di editor berformat halaman A4. Setiap simpanan menjadi versi baru.",
  },
  {
    title: "Paragraf dipasangkan",
    text: "ReVisit mencocokkan tiap paragraf dengan versi sebelumnya di bab yang sama berdasarkan kemiripan kata, lalu menandai kata yang dihapus dan ditambahkan.",
  },
  {
    title: "Dosen meninjau",
    text: "Dosen hanya membuka paragraf yang berubah, menulis catatan revisi di paragrafnya, lalu menerima atau mengembalikan klaim mahasiswa.",
  },
  {
    title: "Siap sempro",
    text: "Setelah ACC, isi skripsi, catatan revisi, dan bank pertanyaan dosen menjadi kartu latihan tanya jawab yang diulang berkala.",
  },
];

const flow: { status: RevisionStatus; text: string }[] = [
  { status: "TERBUKA", text: "Dosen menulis catatan" },
  { status: "DIKLAIM", text: "Mahasiswa mengklaim selesai" },
  { status: "DITERIMA", text: "Dosen menerima perbaikan" },
];

export function HowItWorks() {
  return (
    <section id="cara-kerja" aria-labelledby="cara-kerja-judul" className="border-t py-16 sm:py-24">
      <SectionHeading id="cara-kerja-judul" eyebrow="Cara kerja" title="Dari draf pertama sampai siap sempro.">
        Empat langkah yang sama di setiap putaran revisi.
      </SectionHeading>

      <ol className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ title, text }, i) => (
          <li key={title}>
            <Reveal delay={i * 150} className="relative h-full border-t-2 border-primary pt-5">
              <span className="font-draft text-4xl font-semibold text-primary/30" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </Reveal>
          </li>
        ))}
      </ol>

      <Reveal className="mt-14 rounded-xl border bg-card p-6 sm:p-8">
        <h3 className="font-semibold">Perjalanan satu catatan revisi</h3>
        <ol className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
          {flow.map(({ status, text }, i) => (
            <li key={status} className="flex items-center gap-4">
              {i > 0 && <ArrowRight aria-hidden className="hidden size-5 shrink-0 text-muted-foreground sm:block" />}
              <Reveal delay={300 + i * 300}>
                <StatusBadge status={status} />
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
        <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">
          Jika perbaikannya belum cukup, dosen memilih <StatusBadge status="DITOLAK" className="align-middle text-foreground" /> dan
          catatan kembali ke mahasiswa. Klaim pada paragraf yang tidak berubah sama sekali diberi tanda peringatan.
        </p>
      </Reveal>
    </section>
  );
}
