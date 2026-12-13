"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { answerCard, generateAiCards, startPractice } from "@/lib/services/practice";

export async function beginPractice() {
  const user = await requireUser();
  return runAction(async () => ({ cards: await startPractice(user) }));
}

const answerSchema = z.object({
  cardId: z.string().min(1).max(64),
  hasil: z.enum(["BISA", "RAGU", "BELUM"]),
  // Satu kartu yang dibiarkan terbuka lebih dari satu jam tidak dihitung sebagai lama menjawab.
  durasiDetik: z.number().int().min(0).transform((detik) => Math.min(detik, 3600)),
});

export async function recordAnswer(input: z.input<typeof answerSchema>) {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return fail("Jawaban tidak terbaca. Coba lagi.");
  const user = await requireUser();
  return runAction(() => answerCard(user, parsed.data));
}

export async function generateQuestions(bab: number) {
  const parsed = z.number().int().min(1).max(99).safeParse(bab);
  if (!parsed.success) return fail("Pilih bab dari daftar.");
  const user = await requireUser();
  return runAction(async () => {
    const result = await generateAiCards(user, { bab: parsed.data });
    revalidatePath("/mahasiswa/latihan");
    return result;
  });
}
