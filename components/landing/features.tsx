import {
  BrainCircuit,
  CalendarDays,
  FileUp,
  GitCompareArrows,
  Library,
  ListChecks,
  PenLine,
  TriangleAlert,
  Users,
} from "lucide-react";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const features = [
  {
    icon: FileUp,
    title: "Impor dari Word",
    text: "Judul “BAB n” dikenali otomatis, sehingga paragraf tersusun per bab tanpa perlu diatur ulang.",
    for: "Mahasiswa",
  },
  {
    icon: PenLine,
    title: "Editor berformat skripsi",
    text: "Tulis di browser dengan tampilan halaman A4 Times New Roman, lalu unduh kembali sebagai .docx kapan saja.",
    for: "Mahasiswa",
  },
  {
    icon: GitCompareArrows,
    title: "Perbandingan kata per kata",
    text: "Hanya paragraf yang berubah yang ditampilkan, dengan kata yang dihapus dan ditambahkan disorot warna.",
    for: "Dosen",
  },
  {
    icon: ListChecks,
    title: "Catatan revisi yang menempel",
    text: "Catatan dosen ikut pindah ke paragraf pasangannya di versi berikutnya, lengkap dengan riwayat statusnya.",
    for: "Dosen & mahasiswa",
  },
  {
    icon: TriangleAlert,
    title: "Peringatan klaim kosong",
    text: "Jika revisi diklaim selesai tetapi paragrafnya sama persis, dosen langsung melihat tandanya.",
    for: "Dosen",
  },
  {
    icon: CalendarDays,
    title: "Jadwal bimbingan",
    text: "Mahasiswa mengajukan sesi, dosen menyetujui, lalu menutupnya dengan ringkasan pertemuan.",
    for: "Dosen & mahasiswa",
  },
  {
    icon: BrainCircuit,
    title: "Latihan sempro",
    text: "Kartu isian dari kalimat penting skripsi, diulang dengan sistem Leitner tiga kotak. Soal tambahan dari AI bersifat opsional.",
    for: "Mahasiswa",
  },
  {
    icon: Library,
    title: "Bank pertanyaan",
    text: "Dosen menyimpan pertanyaan sidang yang sering muncul, dan pertanyaan itu ikut masuk ke latihan mahasiswanya.",
    for: "Dosen",
  },
  {
    icon: Users,
    title: "Kelola prodi",
    text: "Admin membuat akun mahasiswa dan dosen, lalu memasangkan pembimbing pada setiap skripsi.",
    for: "Admin",
  },
];

export function Features() {
  return (
    <section id="fitur" aria-labelledby="fitur-judul" className="border-t py-16 sm:py-24">
      <SectionHeading id="fitur-judul" eyebrow="Fitur" title="Semua yang dibutuhkan satu putaran bimbingan.">
        Dari menulis draf, meninjau perubahan, menjadwalkan pertemuan, sampai
        berlatih menjawab pertanyaan penguji.
      </SectionHeading>

      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, text, for: audience }, i) => (
          <li key={title}>
            <Reveal
              delay={(i % 3) * 120}
              className="group h-full rounded-xl border bg-card p-6 transition-[border-color,box-shadow] hover:border-selected-border hover:shadow-md"
            >
              <span className="inline-flex size-11 items-center justify-center rounded-lg bg-accent text-accent-foreground transition-transform group-hover:-rotate-6 motion-reduce:transition-none">
                <Icon aria-hidden className="size-5" />
              </span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-muted-foreground">{text}</p>
              <p className="mt-4 text-xs font-medium text-accent-foreground">{audience}</p>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
