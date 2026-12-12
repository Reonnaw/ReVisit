import "server-only";
import { UserError } from "@/lib/services/errors";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export function fail(error: string) {
  return { ok: false as const, error };
}

/** Menjalankan service dan mengubah error menjadi pesan untuk form. */
export async function runAction<T extends object>(task: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, ...(await task()) };
  } catch (error) {
    if (error instanceof UserError) return fail(error.message);
    console.error(error);
    return fail("Server sedang bermasalah. Coba lagi beberapa saat lagi.");
  }
}
