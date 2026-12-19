import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { REVISION_STATUS_LABEL } from "@/lib/labels";
import { REVISION_DOT } from "@/components/status-badge";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const steps = [
  {
    actor: "Mahasiswa",
    title: "Kirim draf",
    text: "Unggah file Word (.docx, maks. 10 MB) atau tulis langsung di editor berformat halaman A4. Setiap simpanan menjadi versi baru.",
  },
  {
    actor: "ReVisit",
    title: "Paragraf dipasangkan",
    text: "Tiap paragraf dicocokkan dengan versi sebelumnya di bab yang sama berdasarkan kemiripan kata, lalu kata yang dihapus dan ditambahkan ditandai.",
  },
  {
    actor: "Dosen",
    title: "Tinjau dan beri catatan",
    text: "Dosen hanya membuka paragraf yang berubah, menulis catatan di paragrafnya, lalu menerima atau mengembalikan klaim mahasiswa.",
  },
  {
    actor: "Setelah ACC",
    title: "Siap sempro",
    text: "Isi skripsi, catatan revisi, dan bank pertanyaan dosen menjadi kartu latihan tanya jawab yang diulang berkala.",
  },
];

/** Nama status di dalam kalimat; StatusBadge memakai flex sehingga tidak sejajar dengan baris teks. */
function Status({ status }: { status: RevisionStatus }) {
  return (
    <span className="font-semibold whitespace-nowrap">
      <span aria-hidden className={`mr-1.5 inline-block size-2.5 rounded-full align-middle ${REVISION_DOT[status]}`} />
      {REVISION_STATUS_LABEL[status]}
    </span>
  );
}

export function HowItWorks() {
  return (
    <section id="cara-kerja" aria-labelledby="cara-kerja-judul" className="border-y bg-card">
      <div className="wadah py-16 sm:py-24">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionHeading id="cara-kerja-judul" title="Dari draf pertama sampai siap sempro.">
            Langkah yang sama berulang di setiap putaran revisi, sampai dosen memberi ACC.
          </SectionHeading>
        </div>

        <ol className="relative border-l-2 border-dashed border-ink-red/50 pl-8">
          {steps.map(({ actor, title, text }, i) => (
            <li key={title} className="relative pb-10 last:pb-0">
              <span aria-hidden className="absolute top-1.5 -left-[2.6rem] size-4 rounded-full border-[3px] border-card bg-ink-red ring-2 ring-ink-red" />
              <Reveal delay={i * 120}>
                <p className="w-fit bg-foreground px-2 py-0.5 text-sm font-semibold text-background">{actor}</p>
                <h3 className="mt-2 font-draft text-2xl font-semibold sm:text-3xl">{title}</h3>
                <p className="mt-2 max-w-prose text-muted-foreground">{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>

      <Reveal className="mt-16 max-w-3xl text-lg leading-loose">
        <p>
          Satu catatan revisi berjalan dari <Status status="TERBUKA" /> ke{" "}
          <Status status="DIKLAIM" /> lalu{" "}
          <Status status="DITERIMA" />. Jika perbaikannya kurang, dosen
          memilih <Status status="DITOLAK" /> dan catatan kembali ke
          mahasiswa.
        </p>
      </Reveal>
      </div>
    </section>
  );
}
