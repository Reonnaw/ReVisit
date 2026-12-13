"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { createQuestion, deleteQuestion } from "@/lib/services/question";

const questionSchema = z.object({
  bab: z.coerce.number().int().min(1, "Pilih bab 1 sampai 10.").max(10, "Pilih bab 1 sampai 10."),
  pertanyaan: z.string().trim().min(10, "Pertanyaan minimal 10 karakter.").max(500),
});

export async function addQuestion(input: z.input<typeof questionSchema>) {
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const user = await requireUser();
  return runAction(async () => {
    await createQuestion(user, parsed.data);
    revalidatePath("/bank-pertanyaan");
    return {};
  });
}

export async function removeQuestion(id: string) {
  const parsed = z.string().min(1).max(64).safeParse(id);
  if (!parsed.success) return fail("Pertanyaan tidak ditemukan.");
  const user = await requireUser();
  return runAction(async () => {
    await deleteQuestion(user, parsed.data);
    revalidatePath("/bank-pertanyaan");
    return {};
  });
}
