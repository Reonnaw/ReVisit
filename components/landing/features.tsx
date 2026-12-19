import { RoleTab } from "@/components/role-tab";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const groups = [
  {
    peran: "mahasiswa",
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
    peran: "dosen",
    role: "Untuk dosen",
    features: [
      {
        title: "Kabar terbaru",
        text: "Versi baru dan klaim perbaikan dari semua mahasiswa bimbingan tampil di satu daftar di dashboard.",
      },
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
    peran: "admin",
    role: "Untuk admin prodi",
    features: [
      {
        title: "Kelola akun dan skripsi",
        text: "Buat akun mahasiswa dan dosen, daftarkan skripsi, lalu pasangkan atau ganti dosen pembimbingnya.",
      },
      {
        title: "Bank pertanyaan prodi",
        text: "Rapikan pertanyaan dari semua dosen, supaya bahan latihan mahasiswa tetap terjaga.",
      },
    ],
  },
] as const;

export function Features() {
  return (
    <section id="fitur" aria-labelledby="fitur-judul" className="wadah py-16 sm:py-24">
      <SectionHeading id="fitur-judul" title="Semua yang dibutuhkan satu putaran bimbingan.">
        Dari menulis draf, meninjau perubahan, menjadwalkan pertemuan, sampai
        berlatih menjawab pertanyaan penguji.
      </SectionHeading>

      <div className="mt-14 grid gap-10">
        {groups.map(({ peran, role, features }) => (
          <Reveal key={role}>
            <RoleTab peran={peran} label={<h3 className="font-draft text-xl font-semibold sm:text-2xl">{role}</h3>}>
              <dl className="grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {features.map(({ title, text }) => (
                  <div key={title}>
                    <dt className="font-draft text-xl leading-tight font-semibold">{title}</dt>
                    <dd className="mt-2 text-muted-foreground">{text}</dd>
                  </div>
                ))}
              </dl>
            </RoleTab>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
