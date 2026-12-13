import "server-only";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "./access";
import { UserError } from "./errors";

function requireEditor(user: SessionUser) {
  if (user.role !== "DOSEN" && user.role !== "ADMIN") throw new UserError("Bank pertanyaan hanya untuk dosen dan admin.");
}

export function listQuestions() {
  return prisma.questionTemplate.findMany({
    orderBy: [{ bab: "asc" }, { id: "asc" }],
    select: { id: true, bab: true, pertanyaan: true, dibuatOleh: { select: { id: true, nama: true } } },
  });
}

export async function createQuestion(user: SessionUser, input: { bab: number; pertanyaan: string }) {
  requireEditor(user);
  await prisma.questionTemplate.create({ data: { ...input, dibuatOlehId: user.id } });
}

/** Kartu latihan menyalin teks pertanyaan, jadi menghapus pertanyaan tidak menghapus kartu yang sudah ada. */
export async function deleteQuestion(user: SessionUser, id: string) {
  requireEditor(user);
  const { count } = await prisma.questionTemplate.deleteMany({
    where: { id, ...(user.role === "ADMIN" ? {} : { dibuatOlehId: user.id }) },
  });
  if (count === 0) throw new UserError("Pertanyaan tidak ditemukan atau bukan milikmu.");
}
