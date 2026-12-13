"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { fail, runAction } from "@/lib/action-result";
import { setThesisStatus } from "@/lib/services/thesis";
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

const statusSchema = z.object({
  thesisId: thesisIdSchema,
  status: z.enum(["BIMBINGAN", "ACC_SEMPRO", "ACC_SIDANG"]),
});

export async function changeStatus(input: z.input<typeof statusSchema>) {
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return fail("Pilih status dari daftar.");
  const user = await requireUser();
  return runAction(async () => {
    await setThesisStatus(user, parsed.data);
    revalidatePath(`/skripsi/${parsed.data.thesisId}`);
    return {};
  });
}
