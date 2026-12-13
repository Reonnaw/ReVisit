"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { reviewRevisionItem } from "@/lib/services/revision";

const reviewSchema = z.object({
  itemId: z.string().min(1).max(64),
  keputusan: z.enum(["DITERIMA", "DITOLAK"]),
  catatan: z.string().trim().max(1000).optional(),
});

export async function reviewItem(input: z.input<typeof reviewSchema>) {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return fail("Catatan maksimal 1.000 karakter.");
  const user = await requireUser();
  return runAction(async () => {
    const { thesisId } = await reviewRevisionItem(user, parsed.data);
    revalidatePath(`/skripsi/${thesisId}`);
    return {};
  });
}
