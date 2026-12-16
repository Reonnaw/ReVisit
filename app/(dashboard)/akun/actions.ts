"use server";

import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { newPasswordSchema } from "@/lib/auth/schema";
import { changePassword } from "@/lib/services/user";

const passwordSchema = z
  .object({ lama: z.string().min(1, "Isi kata sandi lama.").max(200), baru: newPasswordSchema, ulangi: z.string() })
  .refine(({ baru, ulangi }) => baru === ulangi, "Kata sandi baru dan ulangannya belum sama.");

export async function updatePassword(input: z.input<typeof passwordSchema>) {
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const user = await requireUser();
  return runAction(async () => {
    await changePassword(user, parsed.data);
    return {};
  });
}
