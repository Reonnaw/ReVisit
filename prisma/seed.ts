import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import { DEMO_PASSWORD } from "../lib/demo";
import { PrismaClient, type Prisma } from "../lib/generated/prisma/client";
import type { PracticeResult, RevisionAction, RevisionStatus } from "../lib/generated/prisma/enums";
import { hashText } from "../lib/matching/hash";
import { matchParagraphs } from "../lib/matching/match";
import { normalizeText } from "../lib/matching/normalize";
import { DEMO_QUESTIONS, DEMO_THESES, DEMO_USERS, type DemoThesis } from "./demo-data";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }),
});

// Setiap query menempuh jaringan ke Supabase, batas transaksi bawaan 5 detik terlalu pendek.
const TIMEOUT = { timeout: 60_000 };
const DAY = 86_400_000;
const hariLalu = (hari: number) => new Date(Date.now() - hari * DAY);
/** Kolom tanggal dibaca sebagai tengah malam UTC. */
const tanggal = (hari: number) => new Date(hariLalu(hari).toISOString().slice(0, 10));

const STATUS: Record<RevisionAction, RevisionStatus> = {
  DIBUAT: "TERBUKA",
  DIKLAIM: "DIKLAIM",
  DITERIMA: "DITERIMA",
  DITOLAK: "DITOLAK",
};
const HASIL: Record<string, PracticeResult> = { B: "BISA", R: "RAGU", X: "BELUM" };

async function seedUsers(reset: boolean) {
  const passwordHash = await hash(DEMO_PASSWORD, 10);
  const ids: Record<string, string> = {};
  for (const user of DEMO_USERS) {
    const saved = await prisma.user.upsert({
      where: { email: user.email },
      update: reset ? { nama: user.nama, passwordHash } : {},
      create: { ...user, passwordHash },
    });
    ids[user.email] = saved.id;
  }
  return ids;
}

async function seedThesis(tx: Prisma.TransactionClient, demo: DemoThesis, mahasiswaId: string, dosenId: string) {
  const { id: thesisId, judul, status } = demo;
  await tx.thesis.create({ data: { id: thesisId, judul, status, mahasiswaId, dosenId } });

  type Saved = { id: string; bab: number; teks: string; teksNormal: string; hash: string; matchedFromId: string | null };
  const versions: { id: string; paragraphs: Saved[] }[] = [];
  for (const [i, { hari, catatan, isi }] of demo.versi.entries()) {
    const version = await tx.version.create({
      data: { thesisId, nomor: i + 1, sumber: "EDITOR", catatanMahasiswa: catatan, uploadedAt: hariLalu(hari) },
    });
    const old = versions.at(-1)?.paragraphs ?? [];
    const prepared = isi.map(([bab, teks]) => {
      const teksNormal = normalizeText(teks);
      return { bab, teks, teksNormal, hash: hashText(teksNormal) };
    });
    const matches = matchParagraphs(old, prepared);
    const paragraphs = await tx.paragraph.createManyAndReturn({
      data: prepared.map((paragraph, urutan) => {
        const match = matches[urutan];
        const asal = match === null ? null : old[match];
        return {
          versionId: version.id,
          urutan,
          ...paragraph,
          matchedFromId: asal?.id ?? null,
          matchType: !asal ? "NEW" : asal.hash === paragraph.hash ? "UNCHANGED" : "MODIFIED",
        };
      }),
    });
    versions.push({ id: version.id, paragraphs });
  }

  for (const { versi, kutipan, komentar, riwayat } of demo.catatan) {
    let paragraph = versions[versi - 1].paragraphs.find(({ teks }) => teks.includes(kutipan));
    if (!paragraph) throw new Error(`Kutipan "${kutipan}" tidak ada di ${thesisId} versi ${versi}.`);
    // Catatan menempel pada paragraf pasangannya di versi terbaru, sama seperti saat versi baru disimpan.
    for (const next of versions.slice(versi)) {
      const asal: string = paragraph.id;
      paragraph = next.paragraphs.find(({ matchedFromId }) => matchedFromId === asal);
      if (!paragraph) throw new Error(`Catatan "${komentar}" kehilangan paragrafnya.`);
    }
    await tx.revisionItem.create({
      data: {
        thesisId,
        paragraphId: paragraph.id,
        kutipan,
        komentar,
        status: STATUS[riwayat.at(-1)!.aksi],
        versiDibuat: versi,
        events: {
          create: riwayat.map(({ aksi, versi, hari, catatan }) => ({
            aksi,
            catatan,
            aktorId: aksi === "DIKLAIM" ? mahasiswaId : dosenId,
            versionId: versions[versi - 1].id,
            createdAt: hariLalu(hari),
          })),
        },
      },
    });
  }

  await tx.session.createMany({
    data: demo.jadwal.map(({ hari, mulai, selesai, status, ringkasan }) => ({
      thesisId,
      tanggal: tanggal(hari),
      slotMulai: mulai,
      slotSelesai: selesai,
      status,
      ringkasan,
    })),
  });

  // Kartu bank pertanyaan dengan riwayat jawaban, supaya grafik perkembangan langsung terisi.
  for (const [bab, jawaban] of Object.entries(demo.latihan ?? {})) {
    const { pertanyaan } = DEMO_QUESTIONS.find((question) => question.bab === Number(bab))!;
    const paragraph = versions.at(-1)!.paragraphs.find((p) => p.bab === Number(bab) && p.teks.length > 80)!;
    await tx.studyCard.create({
      data: {
        thesisId,
        sumber: "BANK",
        bab: Number(bab),
        depan: pertanyaan,
        belakang: paragraph.teks,
        paragraphId: paragraph.id,
        attempts: {
          create: [...jawaban].map((huruf, i) => ({
            hasil: HASIL[huruf],
            durasiDetik: 25 + ((i * 17) % 40),
            createdAt: hariLalu(jawaban.length - i),
          })),
        },
      },
    });
  }
}

/** Menghapus skripsi contoh saja; skripsi dan akun lain tidak disentuh. */
async function resetDemo() {
  const thesisId = { in: DEMO_THESES.map(({ id }) => id) };
  await prisma.$transaction([
    prisma.practiceAttempt.deleteMany({ where: { card: { thesisId } } }),
    prisma.studyCard.deleteMany({ where: { thesisId } }),
    prisma.session.deleteMany({ where: { thesisId } }),
    prisma.revisionEvent.deleteMany({ where: { item: { thesisId } } }),
    prisma.revisionItem.deleteMany({ where: { thesisId } }),
    prisma.paragraph.deleteMany({ where: { version: { thesisId } } }),
    prisma.version.deleteMany({ where: { thesisId } }),
    prisma.thesis.deleteMany({ where: { id: thesisId } }),
  ]);
}

// Tanpa --reset aman dijalankan ulang: data yang sudah ada tidak ditimpa atau dihapus.
async function main() {
  const reset = process.argv.includes("--reset");
  if (reset) await resetDemo();
  const ids = await seedUsers(reset);

  for (const demo of DEMO_THESES) {
    if (await prisma.thesis.findUnique({ where: { id: demo.id } })) continue;
    await prisma.$transaction((tx) => seedThesis(tx, demo, ids[demo.mahasiswa], ids["nailah@revisit.test"]), TIMEOUT);
  }

  if ((await prisma.questionTemplate.count()) === 0) {
    await prisma.questionTemplate.createMany({
      data: DEMO_QUESTIONS.map((question) => ({ ...question, dibuatOlehId: ids["admin@revisit.test"] })),
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
