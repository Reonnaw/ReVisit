import { ChevronDown } from "lucide-react";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const questions = [
  {
    q: "Apakah dosen masih bisa membaca skripsi secara utuh?",
    a: "Bisa. Setiap versi dapat dibuka lengkap dalam tampilan halaman A4, dan dosen dapat berpindah antarversi. Daftar perubahan hanya mempercepat peninjauan, bukan menggantikannya.",
  },
  {
    q: "Saya terbiasa menulis di Microsoft Word. Apakah harus pindah?",
    a: "Tidak. Unggah saja file .docx seperti biasa. Beri setiap judul bab gaya Heading 1 dengan teks seperti “BAB I PENDAHULUAN” atau “Bab 2”, agar paragraf dikelompokkan per bab.",
  },
  {
    q: "Bagaimana jika paragraf ditulis ulang total atau dipindah ke bab lain?",
    a: "Paragraf dipasangkan hanya di dalam bab yang sama dan jika kemiripan katanya cukup tinggi. Paragraf yang tidak menemukan pasangan dianggap baru, dan catatan revisi yang paragrafnya hilang ditandai terlepas, bukan dihapus diam-diam.",
  },
  {
    q: "Siapa yang membuat akun?",
    a: "Admin prodi. Admin membuat akun mahasiswa dan dosen, lalu memasangkan dosen pembimbing pada setiap skripsi. Tidak ada pendaftaran terbuka.",
  },
  {
    q: "Apakah fitur AI wajib?",
    a: "Tidak. Kartu latihan utama dibuat dari skripsi dan bank pertanyaan tanpa AI. Pembuatan soal dengan AI hanya muncul jika server dikonfigurasi dengan kunci API.",
  },
  {
    q: "Siapa yang bisa melihat draf saya?",
    a: "Hanya kamu, dosen pembimbingmu, dan admin prodi. File disimpan di penyimpanan privat dan setiap unduhan diperiksa hak aksesnya di server terlebih dahulu.",
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-judul" className="border-t py-16 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <SectionHeading id="faq-judul" eyebrow="Pertanyaan umum" title="Yang sering ditanyakan sebelum mulai." />
        <div className="divide-y rounded-xl border bg-card">
          {questions.map(({ q, a }, i) => (
            <Reveal key={q} delay={i * 80}>
              <details className="group px-5 py-4 sm:px-6">
                <summary className="flex list-none items-center justify-between gap-4 rounded-md font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown
                    aria-hidden
                    className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <p className="mt-3 text-muted-foreground">{a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
