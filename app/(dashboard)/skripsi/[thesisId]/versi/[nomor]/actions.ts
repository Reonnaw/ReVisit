"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { claimRevisionItem, createRevisionItem, deleteRevisionItem, updateRevisionItem } from "@/lib/services/revision";

const idSchema = z.string().min(1).max(64);

const komentarSchema = z.string().trim().min(1).max(2000);

const commentSchema = z.object({
  paragraphId: idSchema,
  kutipan: z.string().trim().min(1).max(1000),
  komentar: komentarSchema,
});

const editSchema = z.object({ itemId: idSchema, komentar: komentarSchema });

const claimSchema = z.object({
  itemId: idSchema,
  catatan: z.string().trim().max(1000).optional(),
});

export async function addComment(input: z.input<typeof commentSchema>) {
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return fail("Tulis komentar dan pastikan kutipan tidak lebih dari 1.000 karakter.");
  const user = await requireUser();
  return runAction(async () => {
    const { thesisId } = await createRevisionItem(user, parsed.data);
    revalidatePath(`/skripsi/${thesisId}`);
    return {};
  });
}

export async function editComment(input: z.input<typeof editSchema>) {
  const parsed = editSchema.safeParse(input);
  if (!parsed.success) return fail("Tulis komentar, maksimal 2.000 karakter.");
  const user = await requireUser();
  return runAction(async () => {
    const { thesisId } = await updateRevisionItem(user, parsed.data);
    revalidatePath(`/skripsi/${thesisId}`);
    return {};
  });
}

export async function deleteComment(itemId: string) {
  const parsed = idSchema.safeParse(itemId);
  if (!parsed.success) return fail("Item revisi tidak ditemukan.");
  const user = await requireUser();
  return runAction(async () => {
    const { thesisId } = await deleteRevisionItem(user, { itemId: parsed.data });
    revalidatePath(`/skripsi/${thesisId}`);
    return {};
  });
}

export async function claimItem(input: z.input<typeof claimSchema>) {
  const parsed = claimSchema.safeParse(input);
  if (!parsed.success) return fail("Catatan maksimal 1.000 karakter.");
  const user = await requireUser();
  return runAction(async () => {
    const { thesisId } = await claimRevisionItem(user, parsed.data);
    revalidatePath(`/skripsi/${thesisId}`);
    return {};
  });
}
