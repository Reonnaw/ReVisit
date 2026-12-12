"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guard";
import { createUploadTarget, importDocxVersion, uploadKeyPattern, VersionError } from "@/lib/services/version";

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

const thesisIdSchema = z.string().min(1).max(64);

const importSchema = z.object({
  thesisId: thesisIdSchema,
  uploadKey: z.string().regex(uploadKeyPattern),
  catatan: z.string().trim().max(1000).optional(),
});

async function run<T>(task: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, ...(await task()) };
  } catch (error) {
    if (error instanceof VersionError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Server sedang bermasalah. Coba lagi beberapa saat lagi." };
  }
}

export async function requestUploadUrl(thesisId: string) {
  const parsed = thesisIdSchema.safeParse(thesisId);
  if (!parsed.success) return { ok: false as const, error: "Skripsi tidak ditemukan." };
  const user = await requireUser();
  return run(() => createUploadTarget(user, parsed.data));
}

export async function importDraft(input: z.input<typeof importSchema>) {
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Data impor tidak valid. Muat ulang halaman lalu coba lagi." };
  }
  const user = await requireUser();
  return run(async () => {
    const nomor = await importDocxVersion(user, parsed.data);
    revalidatePath(`/skripsi/${parsed.data.thesisId}`);
    return { nomor };
  });
}
