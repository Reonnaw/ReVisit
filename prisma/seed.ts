import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import { PrismaClient, type Prisma } from "../lib/generated/prisma/client";
import { hashText, normalizeText } from "../lib/matching/normalize";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }),
});

const DEMO_PASSWORD = "revisit123";
const DEMO_THESIS_ID = "demo-skripsi";

const users = [
  { email: "admin@revisit.test", nama: "Admin Prodi", role: "ADMIN", nimNidn: "ADM001" },
  { email: "nailah@revisit.test", nama: "Nailah", role: "DOSEN", nimNidn: "0011223301" },
  { email: "dosen2@revisit.test", nama: "Hendra Saputra", role: "DOSEN", nimNidn: "0011223302" },
  { email: "arif@revisit.test", nama: "Arif", role: "MAHASISWA", nimNidn: "220101001" },
  { email: "mahasiswa2@revisit.test", nama: "Laras Ayuningtyas", role: "MAHASISWA", nimNidn: "220101002" },
  { email: "mahasiswa3@revisit.test", nama: "Yusuf Maulana", role: "MAHASISWA", nimNidn: "220101003" },
  { email: "mahasiswa4@revisit.test", nama: "Intan Permata", role: "MAHASISWA", nimNidn: "220101004" },
] as const;

const draftV1 = [
  { bab: 1, teks: "Usaha kecil di Kecamatan Sukamaju masih mencatat stok barang secara manual di buku tulis. Cara ini sering menimbulkan selisih antara catatan dan jumlah barang di gudang." },
  { bab: 1, teks: "Rumusan masalah penelitian ini adalah bagaimana merancang aplikasi pencatatan stok yang mudah dipakai oleh pemilik usaha kecil." },
  { bab: 1, teks: "Penelitian ini bertujuan membuat aplikasi pencatatan stok berbasis web untuk usaha kecil." },
  { bab: 2, teks: "Persediaan adalah barang yang disimpan untuk dijual kembali atau dipakai dalam proses produksi. Pencatatan persediaan yang baik membantu pemilik usaha mengambil keputusan pembelian." },
  { bab: 2, teks: "Aplikasi web adalah perangkat lunak yang dijalankan melalui peramban tanpa perlu dipasang di perangkat pengguna." },
  { bab: 3, teks: "Penelitian ini memakai metode pengembangan prototipe dengan melibatkan pemilik usaha sebagai pengguna uji." },
  { bab: 3, teks: "Data dikumpulkan melalui wawancara dan observasi terhadap beberapa pemilik usaha kecil." },
];

// `dari` menunjuk ke posisi paragraf asal di draftV1; kosong berarti paragraf baru.
const draftV2 = [
  { bab: 1, dari: 0, teks: draftV1[0].teks },
  { bab: 1, dari: 1, teks: "Rumusan masalah penelitian ini adalah bagaimana merancang dan menguji aplikasi pencatatan stok berbasis web yang mudah dipakai oleh pemilik usaha kecil." },
  { bab: 1, dari: 2, teks: draftV1[2].teks },
  { bab: 1, teks: "Ruang lingkup penelitian dibatasi pada pencatatan barang masuk dan barang keluar, tanpa fitur pembukuan keuangan." },
  { bab: 2, dari: 3, teks: draftV1[3].teks },
  { bab: 2, dari: 4, teks: draftV1[4].teks },
  { bab: 3, dari: 5, teks: draftV1[5].teks },
  { bab: 3, dari: 6, teks: "Data dikumpulkan melalui wawancara dan observasi terhadap 12 pemilik usaha kecil selama 4 minggu." },
];

const questions = [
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

function paragraphData(bab: number, urutan: number, teks: string) {
  const teksNormal = normalizeText(teks);
  return { bab, urutan, teks, teksNormal, hash: hashText(teksNormal) };
}

async function seedUsers() {
  const passwordHash = await hash(DEMO_PASSWORD, 10);
  const ids: Record<string, string> = {};
  for (const user of users) {
    const saved = await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: { ...user, passwordHash },
    });
    ids[user.email] = saved.id;
  }
  return ids;
}

async function seedThesis(tx: Prisma.TransactionClient, mahasiswaId: string, dosenId: string) {
  await tx.thesis.create({
    data: {
      id: DEMO_THESIS_ID,
      judul: "Rancang Bangun Aplikasi Pencatatan Stok Berbasis Web untuk Usaha Kecil",
      mahasiswaId,
      dosenId,
    },
  });

  const v1 = await tx.version.create({
    data: { thesisId: DEMO_THESIS_ID, nomor: 1, sumber: "EDITOR", catatanMahasiswa: "Draf awal Bab 1 sampai Bab 3." },
  });
  const v2 = await tx.version.create({
    data: { thesisId: DEMO_THESIS_ID, nomor: 2, sumber: "EDITOR", catatanMahasiswa: "Perbaikan rumusan masalah dan teknik pengumpulan data." },
  });

  const oldParagraphs = [];
  for (const [urutan, { bab, teks }] of draftV1.entries()) {
    oldParagraphs.push(
      await tx.paragraph.create({ data: { versionId: v1.id, ...paragraphData(bab, urutan, teks) } }),
    );
  }

  const newParagraphs = [];
  for (const [urutan, { bab, dari, teks }] of draftV2.entries()) {
    const data = paragraphData(bab, urutan, teks);
    const old = dari === undefined ? null : oldParagraphs[dari];
    newParagraphs.push(
      await tx.paragraph.create({
        data: {
          versionId: v2.id,
          ...data,
          matchedFromId: old?.id,
          matchType: !old ? "NEW" : old.hash === data.hash ? "UNCHANGED" : "MODIFIED",
        },
      }),
    );
  }

  const items = [
    { paragraf: 1, kutipan: "bagaimana merancang aplikasi", komentar: "Rumusan masalah belum menyebut pengujian aplikasi.", status: "DITERIMA" },
    { paragraf: 7, kutipan: "beberapa pemilik usaha kecil", komentar: "Sebutkan jumlah responden dan lama pengumpulan data.", status: "DIKLAIM" },
    // Paragrafnya tidak berubah di versi 2: contoh peringatan klaim kosong.
    { paragraf: 6, kutipan: "metode pengembangan prototipe", komentar: "Jelaskan alasan memilih metode prototipe.", status: "DIKLAIM" },
    { paragraf: 4, kutipan: "Persediaan adalah barang yang disimpan", komentar: "Tambahkan sumber pustaka untuk definisi ini.", status: "TERBUKA" },
  ] as const;

  for (const { paragraf, kutipan, komentar, status } of items) {
    await tx.revisionItem.create({
      data: {
        thesisId: DEMO_THESIS_ID,
        paragraphId: newParagraphs[paragraf].id,
        kutipan,
        komentar,
        status,
        versiDibuat: 1,
        events: {
          create: [
            { aktorId: dosenId, aksi: "DIBUAT", versionId: v1.id, createdAt: new Date("2026-12-01T02:00:00Z") },
            ...(status === "TERBUKA"
              ? []
              : [{ aktorId: mahasiswaId, aksi: "DIKLAIM" as const, versionId: v2.id, createdAt: new Date("2026-12-05T02:00:00Z") }]),
            ...(status === "DITERIMA"
              ? [{ aktorId: dosenId, aksi: "DITERIMA" as const, versionId: v2.id, createdAt: new Date("2026-12-07T02:00:00Z") }]
              : []),
          ],
        },
      },
    });
  }
}

// Aman dijalankan ulang: data yang sudah ada tidak ditimpa atau dihapus.
async function main() {
  const ids = await seedUsers();

  if (!(await prisma.thesis.findUnique({ where: { id: DEMO_THESIS_ID } }))) {
    await prisma.$transaction(
      (tx) => seedThesis(tx, ids["arif@revisit.test"], ids["nailah@revisit.test"]),
      // Setiap query menempuh jaringan ke Supabase, batas bawaan 5 detik terlalu pendek.
      { timeout: 60_000 },
    );
  }

  if ((await prisma.session.count({ where: { thesisId: DEMO_THESIS_ID } })) === 0) {
    // Tanggal pengajuan dibuat relatif terhadap hari seed supaya masih bisa disetujui saat demo.
    const lusa = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    await prisma.session.createMany({
      data: [
        {
          thesisId: DEMO_THESIS_ID,
          tanggal: new Date("2026-12-02T00:00:00Z"),
          slotMulai: "10:00",
          slotSelesai: "11:00",
          status: "SELESAI",
          ringkasan: "Rumusan masalah perlu menyebut pengujian aplikasi. Sebutkan jumlah responden dan lama pengumpulan data di Bab 3.",
        },
        { thesisId: DEMO_THESIS_ID, tanggal: new Date(`${lusa}T00:00:00Z`), slotMulai: "13:00", slotSelesai: "14:00" },
      ],
    });
  }

  if ((await prisma.questionTemplate.count()) === 0) {
    await prisma.questionTemplate.createMany({
      data: questions.map((question) => ({ ...question, dibuatOlehId: ids["admin@revisit.test"] })),
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
