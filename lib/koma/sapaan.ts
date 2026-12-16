import type { RevisionStatus, ThesisStatus } from "@/lib/generated/prisma/enums";

export type Suasana = "tenang" | "senang" | "menemani";

/** Suasana dan kalimat Koma mengikuti keadaan skripsi. Koma menemani, tidak pernah menyindir atau menagih. */
export function sapaanKoma(input: {
  status: ThesisStatus;
  latestNomor: number | null;
  counts: Partial<Record<RevisionStatus, number>>;
}): { suasana: Suasana; teks: string } {
  const { status, latestNomor, counts } = input;
  const perluDikerjakan = (counts.TERBUKA ?? 0) + (counts.DITOLAK ?? 0);

  if (latestNomor === null) return { suasana: "tenang", teks: "Kertasnya masih kosong. Satu paragraf dulu juga boleh." };
  if (perluDikerjakan === 1) return { suasana: "menemani", teks: "Tinggal satu catatan. Aku temani." };
  if (perluDikerjakan > 1) {
    return { suasana: "menemani", teks: `Ada ${perluDikerjakan} catatan. Kerjakan satu dulu, aku temani.` };
  }
  if (counts.DIKLAIM) return { suasana: "tenang", teks: "Perbaikanmu sedang dibaca dosen. Aku jaga kertasnya." };
  if (status !== "BIMBINGAN") return { suasana: "senang", teks: "Sudah ACC! Belum titik, baru koma." };
  if (counts.DITERIMA) return { suasana: "senang", teks: "Semua catatan sudah diterima. Istirahat sebentar, yuk." };
  return { suasana: "tenang", teks: "Belum ada catatan. Aku duduk di sini dulu, ya." };
}

// Diperiksa dari atas, jadi alamat yang lebih khusus ditulis lebih dulu.
const KALIMAT_HALAMAN: [RegExp, string | null][] = [
  [/^\/$/, "Sampai jumpa di bimbingan. Aku jaga kertasnya."],
  [/^\/tentang$/, "Telingaku tanda sisipkan, ekorku tanda koma."],
  [/^\/panduan$/, "Baca pelan-pelan saja. Satu langkah dulu."],
  [/^\/masuk$/, "Silakan masuk. Kertasnya sudah kuhangatkan."],
  [/^\/akun$/, "Jangan tulis kata sandi di kertas, ya."],
  [/^\/mahasiswa\/latihan$/, "Jawab keras-keras, aku dengarkan."],
  [/^\/mahasiswa\/jadwal$/, "Siapkan satu pertanyaan buat dosenmu."],
  // Dashboard mahasiswa sudah punya Koma sendiri di atas lembar skripsi.
  [/^\/mahasiswa$/, null],
  [/^\/dosen\/jadwal$/, "Kursinya aku jaga sampai jadwal nanti."],
  [/^\/dosen$/, "Tinjau yang berubah, sisanya kududuki."],
  [/^\/bank-pertanyaan$/, "Pertanyaan bagus bikin telingaku berdiri."],
  [/^\/admin\/skripsi$/, "Satu mahasiswa, satu skripsi. Rapi."],
  [/^\/admin$/, "Semua orang di daftar ini boleh mengelusku."],
  [/^\/skripsi\/[^/]+\/kartu-bimbingan$/, "Tenang, aku tidak ikut tercetak."],
  [/^\/skripsi\/[^/]+\/versi\/[^/]+\/perubahan$/, "Merah dihapus, hijau ditambahkan."],
  [/^\/skripsi\/[^/]+\/versi\/[^/]+$/, "Naskahnya panjang. Kutemani sampai habis."],
  [/^\/skripsi\/[^/]+\/revisi\/[^/]+$/, "Setiap catatan punya cerita."],
  [/^\/skripsi\/[^/]+$/, "Semua versi aman. Tidak ada yang kududuki."],
];

/** Kalimat Koma untuk satu halaman; null berarti halaman itu tidak perlu Koma tambahan. */
export function kalimatHalaman(pathname: string): string | null {
  const cocok = KALIMAT_HALAMAN.find(([pola]) => pola.test(pathname));
  return cocok ? cocok[1] : "Aku duduk di sini dulu, ya.";
}
