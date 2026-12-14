import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const rows = [
  {
    problem: "Dosen membaca ulang seluruh draf",
    detail: "Draf baru datang sebagai file utuh. Untuk menemukan satu kalimat yang diperbaiki, dosen menelusuri puluhan halaman lagi.",
    answer: "Hanya paragraf yang berubah yang ditampilkan, dengan kata yang dihapus dan ditambahkan disorot.",
  },
  {
    problem: "Catatan revisi tercecer di chat dan email",
    detail: "Saat versi berganti, tidak jelas catatan mana yang sudah ditangani dan mana yang terlewat.",
    answer: "Catatan ditulis langsung pada paragrafnya dan ikut pindah ke paragraf yang sama di versi berikutnya.",
  },
  {
    problem: "Klaim “sudah direvisi” sulit dicek",
    detail: "Mahasiswa merasa sudah memperbaiki, padahal paragrafnya tidak berubah. Keduanya baru sadar di pertemuan berikutnya.",
    answer: "Klaim pada paragraf yang teksnya sama persis langsung diberi tanda peringatan untuk dosen.",
  },
];

export function Problem() {
  return (
    <section aria-labelledby="masalah" className="border-t py-16 sm:py-24">
      <SectionHeading id="masalah" title="Revisi skripsi sering tersendat di hal yang sama.">
        Bimbingan bukan lambat karena isinya sulit, tetapi karena waktu habis
        untuk mencari apa yang berubah.
      </SectionHeading>

      <ul className="mt-12">
        {rows.map(({ problem, detail, answer }, i) => (
          <li key={problem}>
            <Reveal delay={i * 100} className="grid gap-4 border-t py-8 md:grid-cols-2 md:gap-12">
              <div>
                <p className="font-draft text-xl font-semibold sm:text-2xl">
                  <span className="ink-strike">{problem}</span>
                </p>
                <p className="mt-2 text-muted-foreground">{detail}</p>
              </div>
              <p className="self-end md:text-lg">
                <span className="font-semibold text-primary">Di ReVisit: </span>
                {answer}
              </p>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
