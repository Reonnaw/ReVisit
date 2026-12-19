import "server-only";
import { generateExamQuestions, isAiEnabled } from "@/lib/ai/groq";
import type { CardSource, PracticeResult } from "@/lib/generated/prisma/enums";
import { buatRonde } from "@/lib/koma/tebak";
import { similarity } from "@/lib/matching/match";
import { normalizeText } from "@/lib/matching/normalize";
import { makeCloze } from "@/lib/practice/cloze";
import { nextReview } from "@/lib/practice/leitner";
import { practiceProgress } from "@/lib/practice/progress";
import { prisma } from "@/lib/prisma";
import { blockKinds, isSubheading, plainText } from "@/lib/skripsi/format";
import type { SessionUser } from "./access";
import { UserError } from "./errors";

const MAX_CLOZE_PER_BAB = 5;
const SESSION_SIZE = 20;
/** Perkembangan dihitung dari jawaban terbaru saja, supaya bab yang sudah membaik tidak terus dianggap lemah. */
const RECENT_ATTEMPTS = 200;

type CardData = { sumber: CardSource; bab: number; depan: string; belakang: string; paragraphId: string | null };

async function latestParagraphs(thesisId: string) {
  const latest = await prisma.version.findFirst({
    where: { thesisId },
    orderBy: { nomor: "desc" },
    select: { paragraphs: { orderBy: { urutan: "asc" }, select: { id: true, bab: true, teks: true, teksNormal: true } } },
  });
  const paragraphs = latest?.paragraphs ?? [];
  // Hanya kalimat isi yang jadi bahan latihan, bukan judul, tabel, gambar, atau rumus.
  const kinds = blockKinds(paragraphs);
  return paragraphs
    .filter((_, i) => ["paragraf", "subjudul", "daftar", "pustaka"].includes(kinds[i]))
    .map((paragraph) => ({ ...paragraph, teks: plainText(paragraph.teks) }));
}

/**
 * Menyamakan kartu latihan dengan versi terbaru: satu kartu per item revisi, per
 * pertanyaan bank untuk bab yang ada, dan beberapa kartu isian per bab. Kartu
 * dikenali dari sumber dan teks depannya, jadi aman dijalankan berulang. Kartu
 * isian dan kartu revisi yang asalnya sudah diubah atau dihapus ikut dihapus.
 */
export async function syncCards(thesisId: string) {
  const paragraphs = await latestParagraphs(thesisId);
  if (paragraphs.length === 0) return;
  const babs = [...new Set(paragraphs.map(({ bab }) => bab).filter((bab) => bab > 0))];

  const [items, questions, existing] = await Promise.all([
    prisma.revisionItem.findMany({
      where: { thesisId },
      select: { komentar: true, kutipan: true, orphan: true, paragraph: { select: { id: true, bab: true, teks: true } } },
    }),
    prisma.questionTemplate.findMany({ where: { bab: { in: babs } }, select: { bab: true, pertanyaan: true } }),
    prisma.studyCard.findMany({
      where: { thesisId, sumber: { in: ["REVISI", "BANK", "ISIAN"] } },
      select: { id: true, sumber: true, bab: true, depan: true, belakang: true, paragraphId: true },
    }),
  ]);

  const desired: CardData[] = items.map(({ komentar, kutipan, orphan, paragraph }) => ({
    sumber: "REVISI",
    bab: paragraph.bab,
    depan: `Pembimbing pernah meminta: “${komentar}” Apa yang Anda perbaiki, dan mengapa?`,
    belakang: orphan ? `Paragraf yang dikomentari sudah dihapus. Kutipan awal: “${kutipan}”` : plainText(paragraph.teks),
    paragraphId: orphan ? null : paragraph.id,
  }));

  // Bagian belakang kartu bank adalah paragraf bab itu yang katanya paling mirip dengan pertanyaan.
  for (const { bab, pertanyaan } of questions) {
    const normal = normalizeText(pertanyaan);
    let best = { paragraph: paragraphs.find((p) => p.bab === bab)!, score: -1 };
    for (const paragraph of paragraphs) {
      // Subjudul pendek mudah menang skor, padahal bukan jawaban.
      if (paragraph.bab !== bab || isSubheading(paragraph.teks)) continue;
      const score = similarity(normal, paragraph.teksNormal);
      if (score > best.score) best = { paragraph, score };
    }
    desired.push({ sumber: "BANK", bab, depan: pertanyaan, belakang: best.paragraph.teks, paragraphId: best.paragraph.id });
  }

  const clozes = paragraphs
    .filter(({ bab }) => bab > 0)
    .flatMap((paragraph) => {
      const cloze = makeCloze(paragraph.teks);
      return cloze ? [{ paragraph, cloze }] : [];
    })
    .sort((a, b) => Number(/\d/.test(b.cloze.jawaban)) - Number(/\d/.test(a.cloze.jawaban)));
  const perBab = new Map<number, number>();
  for (const { paragraph, cloze } of clozes) {
    const count = perBab.get(paragraph.bab) ?? 0;
    if (count >= MAX_CLOZE_PER_BAB) continue;
    perBab.set(paragraph.bab, count + 1);
    desired.push({ sumber: "ISIAN", bab: paragraph.bab, depan: cloze.depan, belakang: cloze.jawaban, paragraphId: paragraph.id });
  }

  const key = (card: { sumber: CardSource; depan: string }) => `${card.sumber}\n${card.depan}`;
  const wanted = new Map(desired.map((card) => [key(card), card]));
  const existingByKey = new Map(existing.map((card) => [key(card), card]));
  const stale = existing.filter((card) => card.sumber !== "BANK" && !wanted.has(key(card))).map(({ id }) => id);

  await prisma.$transaction(
    async (tx) => {
      if (stale.length > 0) {
        await tx.practiceAttempt.deleteMany({ where: { cardId: { in: stale } } });
        await tx.studyCard.deleteMany({ where: { id: { in: stale } } });
      }
      const missing = [...wanted.values()].filter((card) => !existingByKey.has(key(card)));
      if (missing.length > 0) {
        await tx.studyCard.createMany({ data: missing.map((card) => ({ ...card, thesisId })) });
      }
      for (const card of wanted.values()) {
        const old = existingByKey.get(key(card));
        if (old && (old.belakang !== card.belakang || old.paragraphId !== card.paragraphId || old.bab !== card.bab)) {
          await tx.studyCard.update({
            where: { id: old.id },
            data: { bab: card.bab, belakang: card.belakang, paragraphId: card.paragraphId },
          });
        }
      }
    },
    { timeout: 30_000 },
  );
}

/** Ronde tebak kata dengan Koma. Terbuka sejak draf pertama, tidak menunggu ACC seperti latihan sempro. */
export async function listGuessRounds(user: SessionUser) {
  const thesis = await prisma.thesis.findFirst({ where: { mahasiswaId: user.id }, select: { id: true } });
  if (!thesis || user.role !== "MAHASISWA") throw new UserError("Skripsimu belum terdaftar.");
  const rondes = buatRonde((await latestParagraphs(thesis.id)).filter(({ bab }) => bab > 0));
  if (rondes.length === 0) throw new UserError("Drafmu belum punya paragraf yang cukup panjang untuk ditebak.");
  return rondes;
}

async function requirePracticeThesis(user: SessionUser) {
  const thesis = await prisma.thesis.findFirst({
    where: { mahasiswaId: user.id },
    select: { id: true, judul: true, status: true },
  });
  if (!thesis || user.role !== "MAHASISWA") throw new UserError("Skripsimu belum terdaftar.");
  if (thesis.status === "BIMBINGAN") {
    throw new UserError("Latihan terbuka setelah dosen pembimbing memberi ACC sempro.");
  }
  return thesis;
}

export async function getPracticeOverview(user: SessionUser) {
  const thesis = await prisma.thesis.findFirst({
    where: { mahasiswaId: user.id },
    select: { id: true, judul: true, status: true },
  });
  if (!thesis) return null;

  const [boxes, sources, due, paragraphs, attempts] = await Promise.all([
    prisma.studyCard.groupBy({ by: ["kotak"], where: { thesisId: thesis.id }, _count: true }),
    prisma.studyCard.groupBy({ by: ["sumber"], where: { thesisId: thesis.id }, _count: true }),
    prisma.studyCard.count({ where: { thesisId: thesis.id, jadwalUlang: { lte: new Date() } } }),
    latestParagraphs(thesis.id),
    prisma.practiceAttempt.findMany({
      where: { card: { thesisId: thesis.id } },
      orderBy: { createdAt: "desc" },
      take: RECENT_ATTEMPTS,
      select: { hasil: true, durasiDetik: true, card: { select: { bab: true } } },
    }),
  ]);
  return {
    thesis,
    progress: practiceProgress(attempts.map(({ card, ...attempt }) => ({ ...attempt, bab: card.bab }))),
    due,
    boxes: Object.fromEntries(boxes.map(({ kotak, _count }) => [kotak, _count])) as Record<number, number>,
    sources: Object.fromEntries(sources.map(({ sumber, _count }) => [sumber, _count])) as Partial<Record<CardSource, number>>,
    babs: [...new Set(paragraphs.map(({ bab }) => bab).filter((bab) => bab > 0))].sort((a, b) => a - b),
    aiEnabled: isAiEnabled(),
  };
}

export async function startPractice(user: SessionUser) {
  const thesis = await requirePracticeThesis(user);
  await syncCards(thesis.id);
  return prisma.studyCard.findMany({
    where: { thesisId: thesis.id, jadwalUlang: { lte: new Date() } },
    orderBy: [{ kotak: "asc" }, { jadwalUlang: "asc" }],
    take: SESSION_SIZE,
    select: {
      id: true,
      sumber: true,
      bab: true,
      depan: true,
      belakang: true,
      kotak: true,
      paragraph: { select: { teks: true } },
    },
  });
}

export async function answerCard(
  user: SessionUser,
  input: { cardId: string; hasil: PracticeResult; durasiDetik: number },
) {
  const card = await prisma.studyCard.findUnique({
    where: { id: input.cardId },
    select: { kotak: true, thesis: { select: { mahasiswaId: true } } },
  });
  if (!card || user.role !== "MAHASISWA" || card.thesis.mahasiswaId !== user.id) {
    throw new UserError("Kartu tidak ditemukan.");
  }
  const next = nextReview(card.kotak, input.hasil, new Date());
  await prisma.$transaction([
    prisma.studyCard.update({ where: { id: input.cardId }, data: next }),
    prisma.practiceAttempt.create({
      data: { cardId: input.cardId, hasil: input.hasil, durasiDetik: input.durasiDetik },
    }),
  ]);
  return { kotak: next.kotak };
}

export async function generateAiCards(user: SessionUser, input: { bab: number }) {
  if (!isAiEnabled()) throw new UserError("Kartu AI belum diaktifkan di server ini.");
  const thesis = await requirePracticeThesis(user);
  const paragraphs = (await latestParagraphs(thesis.id)).filter(({ bab }) => bab === input.bab);
  if (paragraphs.length === 0) throw new UserError(`Bab ${input.bab} belum punya paragraf di versi terbaru.`);

  let questions;
  try {
    questions = await generateExamQuestions({
      judul: thesis.judul,
      bab: input.bab,
      teks: paragraphs.map(({ teks }) => teks).join("\n\n"),
    });
  } catch (error) {
    console.error(error);
    throw new UserError("Groq belum bisa membuat pertanyaan sekarang. Coba lagi sebentar lagi.");
  }

  const existing = await prisma.studyCard.findMany({
    where: { thesisId: thesis.id, sumber: "AI" },
    select: { depan: true },
  });
  const known = new Set(existing.map(({ depan }) => depan));
  const fresh = questions.filter(({ pertanyaan }) => !known.has(pertanyaan));
  await prisma.studyCard.createMany({
    data: fresh.map(({ pertanyaan, petunjuk }) => ({
      thesisId: thesis.id,
      sumber: "AI" as const,
      bab: input.bab,
      depan: pertanyaan,
      belakang: petunjuk,
    })),
  });
  return { count: fresh.length };
}
