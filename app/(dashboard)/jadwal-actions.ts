"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { requestSession, SESSION_ACTIONS, updateSession } from "@/lib/services/session";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Isi jam dengan format JJ:MM.");

const requestSchema = z.object({
  tanggal: z.iso.date("Pilih tanggal bimbingan."),
  slotMulai: time,
  slotSelesai: time,
});

export async function proposeSession(input: z.input<typeof requestSchema>) {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const user = await requireUser();
  return runAction(async () => {
    await requestSession(user, parsed.data);
    revalidatePath("/mahasiswa/jadwal");
    return {};
  });
}

const updateSchema = z.object({
  sessionId: z.string().min(1).max(64),
  aksi: z.enum(SESSION_ACTIONS),
  ringkasan: z.string().trim().max(2000).optional(),
});

export async function changeSession(input: z.input<typeof updateSchema>) {
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return fail("Ringkasan maksimal 2.000 karakter.");
  const user = await requireUser();
  return runAction(async () => {
    await updateSession(user, parsed.data);
    revalidatePath("/mahasiswa/jadwal");
    revalidatePath("/dosen/jadwal");
    return {};
  });
}
