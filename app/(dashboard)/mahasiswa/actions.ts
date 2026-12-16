"use server";

import { runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { listGuessRounds } from "@/lib/services/practice";

export async function mulaiTebak() {
  const user = await requireUser();
  return runAction(async () => ({ rondes: await listGuessRounds(user) }));
}
