import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PublicHead } from "@/components/public-head";
import { Reveal } from "@/components/landing/reveal";

export const metadata: Metadata = {
  title: "Tentang",
  description:
    "Latar belakang, nilai inovasi, arsitektur, dan rencana pengembangan ReVisit, web bimbingan skripsi berbasis versi.",
};

const innovations = [
  {
    title: "Pencocokan paragraf antarversi",
    text: "Paragraf versi baru dipasangkan dengan paragraf versi lama di bab yang sama memakai kemiripan Jaccard atas kata (ambang 0,6). Hasilnya: daftar paragraf yang diubah, ditambah, dan dihapus, lengkap dengan perbandingan kata per kata.",
  },
  {
    title: "Catatan revisi yang ikut berpindah",
    text: "Saat versi baru masuk, setiap catatan dosen dipindahkan ke paragraf pasangannya. Catatan yang paragrafnya hilang ditandai terlepas agar tetap terlihat, bukan hilang tanpa jejak.",
  },
  {
    title: "Deteksi klaim tanpa perubahan",
    text: "Setiap paragraf disimpan dengan sidik teksnya. Jika mahasiswa mengklaim revisi selesai tetapi teks paragrafnya identik dengan saat catatan ditulis, dosen melihat peringatan.",
  },
  {
    title: "Latihan dari skripsi sendiri",
    text: "Kartu isian dibuat dari kalimat penting skripsi mahasiswa, digabung dengan catatan revisi dan bank pertanyaan dosen, lalu diulang dengan sistem Leitner tiga kotak.",
  },
];

const audiences = [
  { title: "Mahasiswa tingkat akhir", text: "Menyusun draf, menindaklanjuti catatan, menjadwalkan bimbingan, dan berlatih sebelum seminar proposal." },
  { title: "Dosen pembimbing", text: "Meninjau perubahan, menulis catatan pada paragraf, menyetujui sesi, dan menyiapkan bank pertanyaan." },
  { title: "Admin program studi", text: "Membuat akun, mendaftarkan skripsi, dan memasangkan dosen pembimbing." },
];

const stack = [
  ["Aplikasi", "Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript"],
  ["Tampilan", "Tailwind CSS 4, komponen shadcn/ui, ikon Lucide"],
  ["Data", "PostgreSQL di Supabase, diakses lewat Prisma 7"],
  ["Berkas", "Supabase Storage privat; unggahan langsung dari browser dengan signed URL"],
  ["Autentikasi", "Auth.js v5 dengan kata sandi bcrypt dan pembatasan halaman per peran"],
  ["Dokumen", "mammoth untuk membaca .docx, docx untuk membuat .docx unduhan"],
  ["Validasi & uji", "Zod di setiap batas input, Vitest untuk logika inti"],
  ["AI (opsional)", "Groq API untuk menambah soal latihan"],
];

const roadmap = [
  "Masuk dengan akun kampus (SSO) dan sinkronisasi data dari SIAKAD.",
  "Dua dosen pembimbing untuk satu skripsi, masing-masing dengan catatannya.",
  "Notifikasi email atau WhatsApp, melengkapi kabar terbaru yang sudah ada di dashboard.",
  "Peran dosen penguji untuk revisi pascasidang.",
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Reveal>
      <section aria-labelledby={id} className="border-t-2 border-foreground/80 py-12">
        <h2 id={id} className="font-draft text-2xl font-semibold tracking-[-0.01em] sm:text-3xl">
          {title}
        </h2>
        <div className="mt-5">{children}</div>
      </section>
    </Reveal>
  );
}

export default function AboutPage() {
  return (
    <article>
      <PublicHead title="Bimbingan skripsi yang berpusat pada perubahan.">
        ReVisit adalah web bimbingan skripsi untuk mahasiswa, dosen pembimbing,
        dan admin program studi. Fokusnya satu: membuat setiap putaran revisi
        cepat ditinjau dan jelas tindak lanjutnya.
      </PublicHead>
      <div className="wadah max-w-4xl pt-12">

      <Section id="latar-belakang" title="Latar belakang">
        <div className="space-y-4 text-muted-foreground">
          <p>
            Bimbingan skripsi umumnya berjalan lewat pertukaran file. Mahasiswa
            mengirim draf utuh, dosen membaca ulang dari awal untuk mencari bagian
            yang diperbaiki, dan catatan revisi tersebar di chat, email, atau
            kertas. Setiap putaran menghabiskan waktu dosen untuk menemukan
            perubahan, bukan menilainya.
          </p>
          <p>
            Akibatnya catatan mudah terlewat, mahasiswa tidak yakin revisi mana
            yang sudah diterima, dan pertemuan bimbingan habis untuk mengulang
            pembahasan yang sama.
          </p>
          <p>
            Masalah ini kami temukan lewat wawancara dengan tiga alumni dari
            Kedokteran dan Akuntansi Universitas Lampung serta Teknik Kimia
            Institut Teknologi Sepuluh Nopember. Bidangnya jauh berbeda, tetapi
            kesulitan bimbingannya sama.
          </p>
        </div>
      </Section>

      <Section id="tema" title="Kesesuaian tema">
        <p className="text-muted-foreground">
          ReVisit dikembangkan untuk tema <em>Empowering Innovation Through
          Technology</em> dengan subtema <strong className="text-foreground">Pendidikan dan Literasi</strong>.
          Teknologi pembanding teks dipakai untuk memperkuat literasi akademik:
          mahasiswa belajar dari umpan balik yang tercatat per paragraf, dosen
          memakai waktu bimbingan untuk menilai isi, dan proses
          revisi terdokumentasi dari versi pertama sampai ACC.
        </p>
      </Section>

      <Section id="inovasi" title="Solusi dan nilai inovasi">
        <ul className="grid gap-4 sm:grid-cols-2">
          {innovations.map(({ title, text }) => (
            <li key={title} className="border-t-2 border-foreground/80 pt-4">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="pengguna" title="Target pengguna">
        <dl className="ruled divide-y px-5 sm:px-6">
          {audiences.map(({ title, text }) => (
            <div key={title} className="py-4">
              <dt className="font-semibold">{title}</dt>
              <dd className="mt-1 text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="arsitektur" title="Arsitektur dan teknologi">
        <p className="text-muted-foreground">
          Halaman dirender di server. Setiap aksi melewati lapisan service yang
          memeriksa peran dan kepemilikan skripsi sebelum menyentuh database atau
          penyimpanan berkas, sehingga aturan akses berada di satu tempat.
        </p>
        <ol aria-label="Alur permintaan" className="mt-6 flex flex-col gap-2 text-sm font-medium sm:flex-row sm:items-stretch">
          {["Browser", "Next.js: halaman & Server Actions", "Service + cek akses", "PostgreSQL & Storage"].map((step, i) => (
            <li key={step} className="flex flex-1 items-center gap-2">
              {i > 0 && <span aria-hidden className="text-muted-foreground">→</span>}
              <span className="flex-1 rounded-lg bg-accent px-3 py-2 text-center text-accent-foreground">{step}</span>
            </li>
          ))}
        </ol>
        <table className="mt-8 w-full text-left text-sm">
          <caption className="sr-only">Teknologi yang digunakan</caption>
          <tbody className="divide-y">
            {stack.map(([area, tech]) => (
              <tr key={area}>
                <th scope="row" className="w-36 py-3 pr-4 align-top font-semibold">{area}</th>
                <td className="py-3 text-muted-foreground">{tech}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section id="pengembangan" title="Potensi pengembangan">
        <ul className="list-disc space-y-2 pl-5 text-muted-foreground marker:text-primary">
          {roadmap.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>
      </div>
    </article>
  );
}
