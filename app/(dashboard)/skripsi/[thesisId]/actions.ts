"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { fail, runAction } from "@/lib/action-result";
import { createUploadTarget, importDocxVersion, uploadKeyPattern } from "@/lib/services/version";

const thesisIdSchema = z.string().min(1).max(64);

const importSchema = z.object({
  thesisId: thesisIdSchema,
  uploadKey: z.string().regex(uploadKeyPattern),
  catatan: z.string().trim().max(1000).optional(),
});

export async function requestUploadUrl(thesisId: string) {
  const parsed = thesisIdSchema.safeParse(thesisId);
  if (!parsed.success) return fail("Skripsi tidak ditemukan.");
  const user = await requireUser();
  return runAction(() => createUploadTarget(user, parsed.data));
}

export async function importDraft(input: z.input<typeof importSchema>) {
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Data impor tidak valid. Muat ulang halaman lalu coba lagi.");
  }
  const user = await requireUser();
  return runAction(async () => {
    const nomor = await importDocxVersion(user, parsed.data);
    revalidatePath(`/skripsi/${parsed.data.thesisId}`);
    return { nomor };
  });
}
