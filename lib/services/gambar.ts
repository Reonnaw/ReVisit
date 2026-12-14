import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { GAMBAR_FILE } from "@/lib/skripsi/format";
import { imageInfo, readLimited } from "@/lib/skripsi/image";
import { storage } from "@/lib/storage";
import { canAccessThesis, type SessionUser } from "./access";
import { UserError } from "./errors";

export const MAX_GAMBAR_BYTES = 5 * 1024 * 1024;
/** Batas gambar yang disimpan dari satu file Word, supaya satu impor tidak memenuhi penyimpanan. */
export const MAX_GAMBAR_PER_DOCX = 100;

const gambarKey = (thesisId: string, file: string) => `${thesisId}/gambar/${file}`;

/**
 * Menyimpan gambar naskah dengan nama dari hash isinya, jadi gambar yang sama di
 * banyak versi hanya disimpan sekali. Null untuk format selain PNG dan JPEG.
 */
export async function saveGambar(thesisId: string, bytes: Uint8Array) {
  if (bytes.length > MAX_GAMBAR_BYTES) return null;
  const info = imageInfo(bytes);
  if (!info || !info.lebar || !info.tinggi) return null;
  const src = `${createHash("sha1").update(bytes).digest("hex")}.${info.ext}`;
  await storage.upload(gambarKey(thesisId, src), bytes, info.ext === "png" ? "image/png" : "image/jpeg");
  return { src, lebar: info.lebar, tinggi: info.tinggi };
}

/** Pemilik skripsi dicek sebelum badan permintaan dibaca. */
export async function uploadGambar(user: SessionUser, thesisId: string, body: ReadableStream<Uint8Array> | null) {
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId }, select: { mahasiswaId: true } });
  if (!thesis || user.role !== "MAHASISWA" || thesis.mahasiswaId !== user.id) {
    throw new UserError("Skripsi tidak ditemukan.");
  }
  const bytes = await readLimited(body, MAX_GAMBAR_BYTES);
  if (!bytes) throw new UserError("Ukuran gambar melebihi 5 MB.");
  const saved = await saveGambar(thesisId, bytes);
  if (!saved) throw new UserError("Gunakan gambar PNG atau JPG.");
  return saved;
}

export function loadGambar(thesisId: string) {
  return async (src: string) => (GAMBAR_FILE.test(src) ? storage.download(gambarKey(thesisId, src)).catch(() => null) : null);
}

export async function readGambar(user: SessionUser, thesisId: string, file: string) {
  if (!GAMBAR_FILE.test(file)) return null;
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId }, select: { mahasiswaId: true, dosenId: true } });
  if (!thesis || !canAccessThesis(user, thesis)) return null;
  return storage.download(gambarKey(thesisId, file)).catch(() => null);
}
