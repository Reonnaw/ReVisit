"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { saveEditorVersion } from "@/lib/services/version";

const saveSchema = z.object({
  thesisId: z.string().min(1).max(64),
  baseNomor: z.number().int().min(0),
  catatan: z.string().trim().max(1000).optional(),
  paragraphs: z
    .array(
      z.object({
        bab: z.number().int().min(0).max(99),
        // Spasi dan baris baru dirapikan seperti hasil impor .docx.
        teks: z.string().max(20_000).transform((teks) => teks.replace(/\s+/g, " ").trim()),
        fromId: z.string().max(64).nullable(),
      }),
    )
    .max(5000),
});

export async function saveDraft(input: z.input<typeof saveSchema>) {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return fail("Draf tidak bisa dibaca. Paragraf maksimal 20.000 karakter.");
  const user = await requireUser();
  const { paragraphs, ...rest } = parsed.data;
  return runAction(async () => {
    const nomor = await saveEditorVersion(user, { ...rest, paragraphs: paragraphs.filter(({ teks }) => teks) });
    revalidatePath(`/skripsi/${rest.thesisId}`);
    return { nomor };
  });
}
