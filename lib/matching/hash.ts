import { createHash } from "node:crypto";

/** Dipisah dari normalize.ts karena node:crypto tidak bisa dimuat di browser. */
export function hashText(teksNormal: string): string {
  return createHash("sha1").update(teksNormal).digest("hex");
}
