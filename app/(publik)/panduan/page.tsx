import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/landing/reveal";

export const metadata: Metadata = {
  title: "Panduan",
  description: "Langkah demi langkah memakai ReVisit untuk mahasiswa, dosen pembimbing, dan admin prodi.",
};

type Guide = { id: string; role: string; intro: string; steps: { title: string; text: string }[] };

const guides: Guide[] = [
  {
    id: "mahasiswa",
    role: "Mahasiswa",
    intro: "Mulai dari Dashboard, lalu buka skripsimu.",
    steps: [
      {
        title: "Kirim draf pertama",
        text: "Di bagian “Kirim draf baru”, impor file .docx atau pilih “Mulai menulis di editor”. Beri judul bab gaya Heading 1, misalnya “BAB I PENDAHULUAN”, agar paragraf terkelompok per bab.",
      },
      {
        title: "Baca catatan dosen",
        text: "Buka versi terbaru dari “Riwayat versi”. Catatan dosen tampil di samping paragrafnya, lengkap dengan statusnya.",
      },
      {
        title: "Perbaiki lalu simpan versi baru",
        text: "Edit di editor dan tekan “Simpan sebagai versi n”, atau impor file Word yang sudah diperbaiki. Catatan dosen otomatis pindah ke paragraf yang sama di versi baru.",
      },
      {
        title: "Tandai catatan yang sudah diperbaiki",
        text: "Pada catatan revisi, pilih “Tandai sudah diperbaiki”. Dosen akan melihatnya di daftar perubahan versi itu.",
      },
      {
        title: "Ajukan jadwal bimbingan",
        text: "Di menu “Jadwal bimbingan”, pilih tanggal serta jam mulai dan selesai. Statusnya berubah begitu dosen menyetujui. Bimbingan yang sudah selesai terkumpul di “Kartu bimbingan” yang siap dicetak.",
      },
      {
        title: "Berlatih sebelum sempro",
        text: "Setelah dosen memberi status ACC sempro, buka “Latihan sempro” dan tekan “Mulai latihan”. Kartu yang belum kamu kuasai akan muncul lebih sering, dan “Perkembangan per bab” menunjukkan bab yang perlu diulang.",
      },
    ],
  },
  {
    id: "dosen",
    role: "Dosen pembimbing",
    intro: "Dashboard menampilkan semua mahasiswa bimbingan beserta versi terbarunya.",
    steps: [
      {
        title: "Tinjau perubahan",
        text: "Buka skripsi mahasiswa, lalu buka daftar perubahan pada versi terbaru. Hanya paragraf yang diubah, ditambah, atau dihapus yang ditampilkan, dengan kata yang berubah disorot.",
      },
      {
        title: "Tulis catatan revisi",
        text: "Di tampilan versi, blok teks pada paragraf yang perlu diperbaiki, lalu tulis komentarnya. Komentar bisa diubah atau dihapus selama mahasiswa belum menanggapinya.",
      },
      {
        title: "Nilai klaim mahasiswa",
        text: "Untuk catatan yang diklaim selesai, pilih “Terima” atau “Belum sesuai”. Klaim pada paragraf yang tidak berubah sama sekali diberi tanda peringatan.",
      },
      {
        title: "Kelola jadwal",
        text: "Di “Jadwal bimbingan”, setujui atau tolak pengajuan, lalu tandai selesai dan tulis ringkasan pertemuan.",
      },
      {
        title: "Beri ACC dan siapkan pertanyaan",
        text: "Ubah status skripsi menjadi “ACC sempro” saat siap. Tambahkan pertanyaan yang sering muncul di “Bank pertanyaan” agar ikut menjadi bahan latihan mahasiswa.",
      },
    ],
  },
  {
    id: "admin",
    role: "Admin prodi",
    intro: "Admin menyiapkan akun dan skripsi sebelum bimbingan dimulai.",
    steps: [
      {
        title: "Tambah akun",
        text: "Di menu “Pengguna”, isi nama, email, NIM atau NIDN, peran, dan kata sandi awal, lalu bagikan email dan kata sandinya kepada pengguna. Pilih “Ubah” untuk memperbaiki data atau memberi kata sandi baru.",
      },
      {
        title: "Daftarkan skripsi",
        text: "Di menu “Skripsi”, pilih mahasiswa, tulis judul, dan pilih dosen pembimbing. Judul dan pembimbing bisa diganti kapan saja.",
      },
      {
        title: "Kelola bank pertanyaan",
        text: "Admin dapat melihat dan merapikan semua pertanyaan di bank pertanyaan prodi.",
      },
    ],
  },
];

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="py-12 sm:py-16">
        <h1 className="font-draft text-4xl leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-5xl">Cara memakai ReVisit</h1>
        <p className="mt-5 text-lg text-muted-foreground">
          Akun dibuat oleh admin prodi. Setelah <Link href="/masuk" className="font-medium text-primary hover:underline">masuk</Link>,
          kamu langsung diarahkan ke halaman sesuai peranmu. Klik namamu di kanan atas untuk mengganti kata sandi.
        </p>
        <nav aria-label="Pilih peran" className="mt-6 flex flex-wrap gap-2">
          {guides.map(({ id, role }) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-sm border bg-card px-4 py-1.5 text-sm font-medium outline-none hover:border-selected-border hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {role}
            </a>
          ))}
        </nav>
      </header>

      {guides.map(({ id, role, intro, steps }) => (
        <section key={id} id={id} aria-labelledby={`${id}-judul`} className="group border-t py-12">
          <Reveal>
            <h2 id={`${id}-judul`} className="font-draft text-2xl font-semibold tracking-[-0.01em] decoration-ink-red decoration-2 underline-offset-8 group-target:underline sm:text-3xl">
              {role}
            </h2>
            <p className="mt-2 text-muted-foreground">{intro}</p>
          </Reveal>
          {/* Garis putus-putus menyambung nomor langkah seperti alur revisi. */}
          <ol className="mt-8 space-y-6">
            {steps.map(({ title, text }, i) => (
              <li
                key={title}
                className="relative not-last:before:absolute not-last:before:top-8 not-last:before:-bottom-6 not-last:before:left-4 not-last:before:border-l not-last:before:border-dashed not-last:before:border-muted-foreground/40"
              >
                <Reveal delay={i * 80} className="flex gap-4">
                  <span
                    aria-hidden
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-muted-foreground">{text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
