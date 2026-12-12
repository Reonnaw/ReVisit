import "server-only";
import { randomUUID } from "node:crypto";
import { DocxError, detectFileKind, parseDocx } from "@/lib/docx/parse";
import { MAX_DOCX_BYTES } from "@/lib/docx/limits";
import { Prisma } from "@/lib/generated/prisma/client";
import { hashText, normalizeText } from "@/lib/matching/normalize";
import { prisma } from "@/lib/prisma";
import { draftFileKey, storage } from "@/lib/storage";
import { canAccessThesis, type SessionUser } from "./access";

/** Kesalahan yang pesannya aman ditampilkan ke pengguna. */
export class VersionError extends Error {}

export const uploadKeyPattern = /^uploads\/[\w-]+\/[0-9a-f-]{36}\.docx$/;

async function requireOwnThesis(user: SessionUser, thesisId: string) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    select: { mahasiswaId: true },
  });
  // Hanya mahasiswa pemilik yang boleh menambah versi.
  if (!thesis || user.role !== "MAHASISWA" || thesis.mahasiswaId !== user.id) {
    throw new VersionError("Skripsi tidak ditemukan.");
  }
}

export async function createUploadTarget(user: SessionUser, thesisId: string) {
  await requireOwnThesis(user, thesisId);
  // shortcut: file yang diunggah tapi tidak pernah diimpor tetap tertinggal di
  // folder uploads/; tambahkan pembersihan berkala jika mulai menumpuk.
  const key = `uploads/${thesisId}/${randomUUID()}.docx`;
  return { key, url: await storage.createUploadUrl(key) };
}

function rejectReason(bytes: Uint8Array): string | null {
  if (bytes.length > MAX_DOCX_BYTES) return "Ukuran file melebihi 10 MB.";
  switch (detectFileKind(bytes)) {
    case "zip":
      return null;
    case "pdf":
      return "File PDF tidak bisa diimpor. Buka naskah di Word, lalu simpan sebagai .docx.";
    case "doc":
      return "Format .doc lama tidak didukung. Buka di Word, lalu pilih Simpan Sebagai .docx.";
    default:
      return "Hanya file Word .docx yang bisa diimpor.";
  }
}

async function readUploadedDocx(uploadKey: string) {
  const bytes = await storage.download(uploadKey);
  const reason = rejectReason(bytes);
  if (reason) throw new VersionError(reason);
  try {
    return await parseDocx(bytes);
  } catch (error) {
    if (error instanceof DocxError) throw new VersionError(error.message);
    throw error;
  }
}

export async function importDocxVersion(
  user: SessionUser,
  input: { thesisId: string; uploadKey: string; catatan?: string },
) {
  const { thesisId, uploadKey, catatan } = input;
  await requireOwnThesis(user, thesisId);
  if (!uploadKey.startsWith(`uploads/${thesisId}/`)) {
    throw new VersionError("File unggahan tidak dikenali.");
  }

  let paragraphs;
  try {
    paragraphs = await readUploadedDocx(uploadKey);
  } catch (error) {
    await storage.remove(uploadKey).catch(() => {});
    throw error;
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        const last = await tx.version.findFirst({
          where: { thesisId },
          orderBy: { nomor: "desc" },
          select: { nomor: true },
        });
        const nomor = (last?.nomor ?? 0) + 1;
        const fileKey = draftFileKey(thesisId, nomor);

        const version = await tx.version.create({
          data: { thesisId, nomor, sumber: "UPLOAD", fileKey, catatanMahasiswa: catatan || null },
        });
        await tx.paragraph.createMany({
          data: paragraphs.map(({ bab, teks }, urutan) => {
            const teksNormal = normalizeText(teks);
            return { versionId: version.id, bab, urutan, teks, teksNormal, hash: hashText(teksNormal) };
          }),
        });

        // Dipindah paling akhir: jika gagal, versi di database ikut dibatalkan.
        // File lama di alamat ini pasti sisa percobaan gagal, karena nomornya belum dipakai.
        await storage.remove(fileKey);
        await storage.move(uploadKey, fileKey);
        return nomor;
      },
      { timeout: 30_000 },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new VersionError("Ada unggahan lain yang sedang diproses. Coba lagi.");
    }
    throw error;
  }
}

export async function getVersionDownloadUrl(user: SessionUser, thesisId: string, nomor: number) {
  const version = await prisma.version.findUnique({
    where: { thesisId_nomor: { thesisId, nomor } },
    select: { fileKey: true, thesis: { select: { mahasiswaId: true, dosenId: true } } },
  });
  if (!version?.fileKey || !canAccessThesis(user, version.thesis)) return null;
  return storage.createDownloadUrl(version.fileKey, `skripsi-v${nomor}.docx`);
}
