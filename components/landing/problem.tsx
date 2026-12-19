import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

/** Ringkasan wawancara tim dengan tiga alumni, sama dengan Bab 1 di proposal. */
const interviews = [
  {
    bidang: "Kedokteran",
    kampus: "Universitas Lampung",
    temuan: "Draf panjang dibaca ulang dari awal, dan poin yang sudah diperbaiki ditanyakan lagi.",
    putar: "lg:-rotate-2",
  },
  {
    bidang: "Akuntansi",
    kampus: "Universitas Lampung",
    temuan: "Perubahan kecil di angka dan tabel tidak langsung terlihat saat draf utuh dikirim ulang.",
    putar: "lg:rotate-1 lg:translate-y-6",
  },
  {
    bidang: "Teknik Kimia",
    kampus: "Institut Teknologi Sepuluh Nopember",
    temuan: "Catatan menumpuk lintas versi, jadi persiapan menghadapi penguji kurang terarah.",
    putar: "lg:-rotate-1",
  },
];

const rows = [
  {
    problem: "Dosen membaca ulang seluruh draf",
    answer: "Hanya paragraf yang berubah yang ditampilkan, dengan kata yang dihapus dan ditambahkan disorot.",
  },
  {
    problem: "Catatan revisi tercecer di chat dan email",
    answer: "Catatan ditulis langsung pada paragrafnya dan ikut pindah ke paragraf yang sama di versi berikutnya.",
  },
  {
    problem: "Klaim “sudah direvisi” sulit dicek",
    answer: "Klaim pada paragraf yang teksnya sama persis langsung diberi tanda peringatan untuk dosen.",
  },
];

export function Problem() {
  return (
    <section aria-labelledby="masalah" className="wadah py-16 sm:py-24">
      <SectionHeading id="masalah" title="Tiga bidang ilmu, satu keluhan yang sama.">
        Sebelum menulis kode, kami mewawancarai tiga alumni. Ini ringkasan yang mereka ceritakan tentang bimbingan skripsi.
      </SectionHeading>

      <ul className="mt-14 grid gap-8 lg:grid-cols-3">
        {interviews.map(({ bidang, kampus, temuan, putar }, i) => (
          <li key={bidang} className={putar}>
            <Reveal delay={i * 120} className="relative sheet klip h-full px-6 pt-10 pb-6">
              <p className="font-draft text-xl leading-snug">{temuan}</p>
              <p className="mt-5 border-t border-dashed pt-3 text-sm">
                <span className="font-semibold">Alumni {bidang}</span>
                <span className="block text-muted-foreground">{kampus}</span>
              </p>
            </Reveal>
          </li>
        ))}
      </ul>

      <ul className="mt-20 ruled divide-y px-5 sm:px-8">
        {rows.map(({ problem, answer }, i) => (
          <li key={problem}>
            <Reveal delay={i * 100} className="grid gap-3 py-7 md:grid-cols-2 md:items-center md:gap-12">
              <p className="font-draft text-2xl leading-tight font-semibold sm:text-3xl">
                <span className="ink-strike">{problem}</span>
              </p>
              <p className="md:text-lg">{answer}</p>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
