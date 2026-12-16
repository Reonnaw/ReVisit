import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const groups = [
  {
    role: "Untuk mahasiswa",
    features: [
      {
        title: "Impor dari Word",
        text: "Judul “BAB n” dikenali otomatis, sehingga paragraf tersusun per bab tanpa perlu diatur ulang.",
      },
      {
        title: "Editor berformat skripsi",
        text: "Tulis di browser dengan tampilan halaman A4 Times New Roman, lalu unduh kembali sebagai .docx kapan saja.",
      },
      {
        title: "Jadwal bimbingan",
        text: "Ajukan tanggal dan jam bimbingan; dosen menutupnya dengan ringkasan, dan semuanya terkumpul di kartu bimbingan siap cetak.",
      },
      {
        title: "Latihan sempro",
        text: "Kartu isian dari kalimat penting skripsimu, diulang dengan sistem Leitner tiga kotak. Soal tambahan dari AI bersifat opsional.",
      },
      {
        title: "Koma, teman mengerjakan skripsi",
        text: "Kucing yang duduk di atas kertasmu. Elus dia, atau tebak kata yang dia tutupi di paragraf tulisanmu sendiri.",
      },
    ],
  },
  {
    role: "Untuk dosen",
    features: [
      {
        title: "Perbandingan kata per kata",
        text: "Hanya paragraf yang berubah yang ditampilkan, dengan kata yang dihapus dan ditambahkan disorot warna.",
      },
      {
        title: "Catatan revisi yang menempel",
        text: "Catatan ikut pindah ke paragraf pasangannya di versi berikutnya, lengkap dengan riwayat statusnya.",
      },
      {
        title: "Peringatan klaim kosong",
        text: "Jika revisi diklaim selesai tetapi paragrafnya sama persis, tandanya langsung terlihat.",
      },
      {
        title: "Bank pertanyaan",
        text: "Simpan pertanyaan sidang yang sering muncul, dan pertanyaan itu ikut masuk ke latihan mahasiswa.",
      },
    ],
  },
  {
    role: "Untuk admin prodi",
    features: [
      {
        title: "Kelola akun dan skripsi",
        text: "Buat akun mahasiswa dan dosen, daftarkan skripsi, lalu pasangkan atau ganti dosen pembimbingnya.",
      },
    ],
  },
];

export function Features() {
  return (
    <section id="fitur" aria-labelledby="fitur-judul" className="border-t py-16 sm:py-24">
      <SectionHeading id="fitur-judul" title="Semua yang dibutuhkan satu putaran bimbingan.">
        Dari menulis draf, meninjau perubahan, menjadwalkan pertemuan, sampai
        berlatih menjawab pertanyaan penguji.
      </SectionHeading>

      <div className="mt-12 space-y-12">
        {groups.map(({ role, features }) => (
          <Reveal key={role} className="grid gap-6 lg:grid-cols-[14rem_1fr] lg:gap-12">
            <h3 className="font-draft text-2xl font-semibold">{role}</h3>
            <dl className="grid gap-x-12 sm:grid-cols-2">
              {features.map(({ title, text }) => (
                <div key={title} className="border-t py-5">
                  <dt className="font-semibold">{title}</dt>
                  <dd className="mt-1.5 text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
