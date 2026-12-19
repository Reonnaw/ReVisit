import type { RevisionAction, SessionStatus, ThesisStatus } from "../lib/generated/prisma/enums";

/**
 * Isi data contoh. Semua waktu ditulis sebagai "berapa hari yang lalu", supaya demo tidak
 * terlihat basi kapan pun data diisi. Isi skripsi adalah karangan untuk contoh.
 */
type Paragraf = [bab: number, teks: string];
export type DemoThesis = {
  id: string;
  mahasiswa: string;
  judul: string;
  status: ThesisStatus;
  versi: { hari: number; catatan: string; isi: Paragraf[] }[];
  catatan: {
    /** Versi tempat catatan dibuat; paragrafnya dicari dari kutipan. */
    versi: number;
    kutipan: string;
    komentar: string;
    riwayat: { aksi: RevisionAction; versi: number; hari: number; catatan?: string }[];
  }[];
  jadwal: { hari: number; mulai: string; selesai: string; status: SessionStatus; ringkasan?: string }[];
  /** Jawaban latihan per bab: B = bisa, R = ragu, X = belum bisa. */
  latihan?: Record<number, string>;
};

export const DEMO_USERS = [
  { email: "admin@revisit.test", nama: "Admin Prodi", role: "ADMIN", nimNidn: "ADM001" },
  { email: "nailah@revisit.test", nama: "Nailah", role: "DOSEN", nimNidn: "0011223301" },
  { email: "rahmat@revisit.test", nama: "Rahmat Hidayat", role: "DOSEN", nimNidn: "0011223302" },
  { email: "arif@revisit.test", nama: "Arif", role: "MAHASISWA", nimNidn: "220101001" },
  { email: "salsa@revisit.test", nama: "Salsa Maharani", role: "MAHASISWA", nimNidn: "220101002" },
  { email: "bagus@revisit.test", nama: "Bagus Pratama", role: "MAHASISWA", nimNidn: "220101003" },
  { email: "citra@revisit.test", nama: "Citra Lestari", role: "MAHASISWA", nimNidn: "220101004" },
  { email: "dimas@revisit.test", nama: "Dimas Wibowo", role: "MAHASISWA", nimNidn: "220101005" },
] as const;

/** Menyalin versi sebelumnya dengan beberapa paragraf diganti, disisipkan, atau dihapus. */
function revisi(asal: Paragraf[], ubah: Record<number, string | null>, sisip: Record<number, Paragraf> = {}): Paragraf[] {
  return asal.flatMap(([bab, teks], i) => {
    const baru: Paragraf[] = ubah[i] === null ? [] : [[bab, ubah[i] ?? teks]];
    return sisip[i] ? [...baru, sisip[i]] : baru;
  });
}

const stok1: Paragraf[] = [
  [1, "PENDAHULUAN"],
  [1, "1.1 Latar Belakang"],
  [1, "Usaha kecil di Kecamatan Sukamaju masih mencatat stok barang secara manual di buku tulis. Cara ini sering menimbulkan selisih antara catatan dan jumlah barang di gudang."],
  [1, "Selisih stok membuat pemilik usaha terlambat memesan barang yang habis dan menumpuk barang yang jarang terjual."],
  [1, "1.2 Rumusan Masalah"],
  [1, "Rumusan masalah penelitian ini adalah bagaimana merancang aplikasi pencatatan stok yang mudah dipakai oleh pemilik usaha kecil."],
  [1, "1.3 Tujuan Penelitian"],
  [1, "Penelitian ini bertujuan membuat aplikasi pencatatan stok berbasis web untuk usaha kecil."],
  [2, "TINJAUAN PUSTAKA"],
  [2, "2.1 Persediaan"],
  [2, "Persediaan adalah barang yang disimpan untuk dijual kembali atau dipakai dalam proses produksi. Pencatatan persediaan yang baik membantu pemilik usaha mengambil keputusan pembelian."],
  [2, "2.2 Aplikasi Web"],
  [2, "Aplikasi web adalah perangkat lunak yang dijalankan melalui peramban tanpa perlu dipasang di perangkat pengguna."],
  [3, "METODE PENELITIAN"],
  [3, "3.1 Metode Pengembangan"],
  [3, "Penelitian ini memakai metode pengembangan prototipe dengan melibatkan pemilik usaha sebagai pengguna uji."],
  [3, "3.2 Teknik Pengumpulan Data"],
  [3, "Data dikumpulkan melalui wawancara dan observasi terhadap beberapa pemilik usaha kecil."],
  [3, "Wawancara dilakukan secara semi-terstruktur agar pemilik usaha dapat menjelaskan cara mereka mencatat stok sehari-hari."],
];
const stok2 = revisi(
  stok1,
  {
    5: "Rumusan masalah penelitian ini adalah bagaimana merancang dan menguji aplikasi pencatatan stok berbasis web yang mudah dipakai oleh pemilik usaha kecil.",
  },
  { 7: [1, "Ruang lingkup penelitian dibatasi pada pencatatan barang masuk dan barang keluar, tanpa fitur pembukuan keuangan."] },
);
const stok3 = revisi(stok2, {
  18: "Data dikumpulkan melalui wawancara dan observasi terhadap 12 pemilik usaha kecil selama 4 minggu.",
});

const gizi1: Paragraf[] = [
  [1, "PENDAHULUAN"],
  [1, "1.1 Latar Belakang"],
  [1, "Anemia pada remaja putri menurunkan konsentrasi belajar dan daya tahan tubuh. Pemeriksaan rutin di sekolah belum menjangkau seluruh siswa."],
  [1, "1.2 Rumusan Masalah"],
  [1, "Penelitian ini menanyakan hubungan antara kebiasaan sarapan dan kadar hemoglobin pada remaja putri."],
  [2, "TINJAUAN PUSTAKA"],
  [2, "2.1 Hemoglobin"],
  [2, "Hemoglobin adalah protein dalam sel darah merah yang mengikat oksigen dan menyalurkannya ke seluruh tubuh."],
  [2, "Kadar hemoglobin dipengaruhi oleh asupan zat besi, pola makan, dan kondisi kesehatan seseorang."],
  [3, "METODE PENELITIAN"],
  [3, "3.1 Desain Penelitian"],
  [3, "Penelitian ini memakai desain potong lintang karena data sarapan dan hemoglobin diambil pada waktu yang sama."],
  [3, "3.2 Sampel"],
  [3, "Sampel dipilih dari siswi kelas sepuluh dengan teknik acak sederhana."],
];
const gizi2 = revisi(gizi1, {
  13: "Sampel sebanyak 86 siswi dipilih dari kelas sepuluh dengan teknik acak sederhana.",
});

const akun1: Paragraf[] = [
  [1, "PENDAHULUAN"],
  [1, "1.1 Latar Belakang"],
  [1, "Koperasi simpan pinjam menyusun laporan keuangan setiap bulan, tetapi pencatatan piutang anggota sering tidak sesuai dengan bukti transaksi."],
  [1, "Ketidaksesuaian ini membuat pengurus sulit menilai kelancaran pembayaran anggota."],
  [2, "TINJAUAN PUSTAKA"],
  [2, "2.1 Piutang"],
  [2, "Piutang adalah hak menagih sejumlah uang kepada pihak lain yang timbul dari penyerahan barang, jasa, atau pinjaman."],
  [3, "METODE PENELITIAN"],
  [3, "3.1 Jenis Penelitian"],
  [3, "Penelitian ini bersifat deskriptif kualitatif dengan studi kasus pada satu koperasi."],
  [3, "3.2 Sumber Data"],
  [3, "Data berasal dari laporan keuangan koperasi dan wawancara dengan pengurus."],
];
const akun2 = revisi(akun1, {
  11: "Data berasal dari laporan keuangan koperasi tahun 2024 sampai 2025 dan wawancara dengan tiga pengurus.",
});

const kimia1: Paragraf[] = [
  [1, "PENDAHULUAN"],
  [1, "1.1 Latar Belakang"],
  [1, "Limbah kulit singkong dari industri tapioka banyak dibuang tanpa diolah, padahal kandungan karbonnya dapat dimanfaatkan sebagai bahan penyerap."],
  [1, "1.2 Tujuan"],
  [1, "Penelitian ini bertujuan menentukan suhu aktivasi terbaik untuk karbon aktif dari kulit singkong."],
  [2, "TINJAUAN PUSTAKA"],
  [2, "2.1 Karbon Aktif"],
  [2, "Karbon aktif adalah bahan berpori dengan luas permukaan besar sehingga mampu menyerap zat warna dan logam dari air."],
];

export const DEMO_THESES: DemoThesis[] = [
  {
    id: "demo-skripsi",
    mahasiswa: "arif@revisit.test",
    judul: "Rancang Bangun Aplikasi Pencatatan Stok Berbasis Web untuk Usaha Kecil",
    status: "BIMBINGAN",
    versi: [
      { hari: 20, catatan: "Draf awal Bab 1 sampai Bab 3.", isi: stok1 },
      { hari: 12, catatan: "Rumusan masalah dan ruang lingkup.", isi: stok2 },
      { hari: 2, catatan: "Jumlah responden dan lama pengumpulan data.", isi: stok3 },
    ],
    catatan: [
      {
        versi: 1,
        kutipan: "bagaimana merancang aplikasi",
        komentar: "Rumusan masalah belum menyebut pengujian aplikasi.",
        riwayat: [
          { aksi: "DIBUAT", versi: 1, hari: 18 },
          { aksi: "DIKLAIM", versi: 2, hari: 12, catatan: "Sudah saya tambah kata menguji." },
          { aksi: "DITERIMA", versi: 2, hari: 10 },
        ],
      },
      {
        versi: 2,
        kutipan: "beberapa pemilik usaha kecil",
        komentar: "Sebutkan jumlah responden dan lama pengumpulan data.",
        riwayat: [
          { aksi: "DIBUAT", versi: 2, hari: 10 },
          { aksi: "DIKLAIM", versi: 3, hari: 2, catatan: "Sudah saya tulis 12 responden selama 4 minggu." },
        ],
      },
      {
        // Paragrafnya tidak berubah di versi 3: contoh peringatan klaim kosong.
        versi: 2,
        kutipan: "metode pengembangan prototipe",
        komentar: "Jelaskan alasan memilih metode prototipe.",
        riwayat: [
          { aksi: "DIBUAT", versi: 2, hari: 10 },
          { aksi: "DIKLAIM", versi: 3, hari: 2, catatan: "Sudah direvisi." },
        ],
      },
      {
        versi: 2,
        kutipan: "Persediaan adalah barang yang disimpan",
        komentar: "Tambahkan sumber pustaka untuk definisi ini.",
        riwayat: [{ aksi: "DIBUAT", versi: 2, hari: 10 }],
      },
    ],
    jadwal: [
      { hari: 18, mulai: "10:00", selesai: "11:00", status: "SELESAI", ringkasan: "Rumusan masalah perlu menyebut pengujian aplikasi." },
      { hari: 10, mulai: "09:00", selesai: "10:00", status: "SELESAI", ringkasan: "Sebutkan jumlah responden dan lama pengumpulan data di Bab 3. Definisi persediaan butuh sumber." },
      { hari: -3, mulai: "13:00", selesai: "14:00", status: "DIAJUKAN" },
    ],
  },
  {
    id: "demo-gizi",
    mahasiswa: "salsa@revisit.test",
    judul: "Hubungan Kebiasaan Sarapan dengan Kadar Hemoglobin pada Remaja Putri",
    status: "ACC_SEMPRO",
    versi: [
      { hari: 30, catatan: "Draf Bab 1 sampai Bab 3.", isi: gizi1 },
      { hari: 15, catatan: "Jumlah sampel.", isi: gizi2 },
    ],
    catatan: [
      {
        versi: 1,
        kutipan: "siswi kelas sepuluh",
        komentar: "Cantumkan jumlah sampelnya.",
        riwayat: [
          { aksi: "DIBUAT", versi: 1, hari: 28 },
          { aksi: "DIKLAIM", versi: 2, hari: 15 },
          { aksi: "DITERIMA", versi: 2, hari: 13 },
        ],
      },
    ],
    jadwal: [{ hari: 13, mulai: "08:00", selesai: "09:00", status: "SELESAI", ringkasan: "Bab 1 sampai 3 sudah siap. Lanjut latihan sempro." }],
    latihan: { 1: "BBBRB", 2: "XRXRB", 3: "BRBB" },
  },
  {
    id: "demo-akuntansi",
    mahasiswa: "bagus@revisit.test",
    judul: "Analisis Pencatatan Piutang Anggota pada Koperasi Simpan Pinjam",
    status: "BIMBINGAN",
    versi: [
      { hari: 14, catatan: "Draf awal.", isi: akun1 },
      { hari: 1, catatan: "Periode laporan dan jumlah narasumber.", isi: akun2 },
    ],
    catatan: [
      {
        versi: 1,
        kutipan: "wawancara dengan pengurus",
        komentar: "Laporan tahun berapa, dan berapa pengurus yang diwawancarai?",
        riwayat: [
          { aksi: "DIBUAT", versi: 1, hari: 11 },
          { aksi: "DIKLAIM", versi: 2, hari: 1 },
        ],
      },
      {
        versi: 1,
        kutipan: "deskriptif kualitatif",
        komentar: "Mengapa studi kasus, bukan survei ke beberapa koperasi?",
        riwayat: [
          { aksi: "DIBUAT", versi: 1, hari: 11 },
          { aksi: "DIKLAIM", versi: 1, hari: 9 },
          { aksi: "DITOLAK", versi: 1, hari: 8, catatan: "Alasannya belum ada di paragraf ini." },
        ],
      },
    ],
    jadwal: [{ hari: -1, mulai: "10:00", selesai: "10:45", status: "DISETUJUI" }],
  },
  {
    id: "demo-kimia",
    mahasiswa: "citra@revisit.test",
    judul: "Pengaruh Suhu Aktivasi terhadap Daya Serap Karbon Aktif dari Kulit Singkong",
    status: "BIMBINGAN",
    versi: [{ hari: 1, catatan: "Draf Bab 1 dan Bab 2, mohon arahan.", isi: kimia1 }],
    catatan: [],
    jadwal: [{ hari: -4, mulai: "09:30", selesai: "10:15", status: "DIAJUKAN" }],
  },
  {
    id: "demo-baru",
    mahasiswa: "dimas@revisit.test",
    judul: "Sistem Peminjaman Ruang Kelas Berbasis Kode QR",
    status: "BIMBINGAN",
    versi: [],
    catatan: [],
    jadwal: [],
  },
];

export const DEMO_QUESTIONS = [
  { bab: 1, pertanyaan: "Mengapa masalah ini penting untuk diteliti sekarang?" },
  { bab: 1, pertanyaan: "Apa perbedaan rumusan masalah dan tujuan penelitian Anda?" },
  { bab: 1, pertanyaan: "Apa batasan penelitian Anda dan mengapa dibatasi di sana?" },
  { bab: 1, pertanyaan: "Siapa yang mendapat manfaat dari hasil penelitian ini?" },
  { bab: 2, pertanyaan: "Teori apa yang menjadi dasar utama penelitian Anda?" },
  { bab: 2, pertanyaan: "Apa yang membedakan penelitian Anda dari penelitian terdahulu?" },
  { bab: 2, pertanyaan: "Bagaimana Anda memilih sumber pustaka yang dipakai?" },
  { bab: 3, pertanyaan: "Mengapa Anda memilih metode penelitian ini?" },
  { bab: 3, pertanyaan: "Bagaimana Anda menentukan jumlah dan kriteria responden?" },
  { bab: 3, pertanyaan: "Bagaimana Anda memastikan data yang dikumpulkan valid?" },
];
