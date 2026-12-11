import { createHash } from "node:crypto";

export function normalizeText(teks: string): string {
  return teks
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function hashText(teksNormal: string): string {
  return createHash("sha1").update(teksNormal).digest("hex");
}
