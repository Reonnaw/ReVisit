import "server-only";
import { randomUUID } from "node:crypto";
import { buildDraftDocx } from "@/lib/docx/export";
import { DocxError, detectFileKind, parseDocx, type ParsedParagraph } from "@/lib/docx/parse";
import { MAX_DOCX_BYTES } from "@/lib/docx/limits";
import { Prisma } from "@/lib/generated/prisma/client";
import type { VersionSource } from "@/lib/generated/prisma/enums";
import { hashText } from "@/lib/matching/hash";
import { matchParagraphs } from "@/lib/matching/match";
import { normalizeText } from "@/lib/matching/normalize";
import { plainText } from "@/lib/skripsi/format";
import { prisma } from "@/lib/prisma";
import { draftFileKey, storage } from "@/lib/storage";
import { canAccessThesis, type SessionUser } from "./access";
import { UserError } from "./errors";
import { loadGambar, MAX_GAMBAR_PER_DOCX, saveGambar } from "./gambar";

export const uploadKeyPattern = /^uploads\/[\w-]+\/[0-9a-f-]{36}\.docx$/;

async function requireOwnThesis(user: SessionUser, thesisId: string) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    select: { mahasiswaId: true },
  });
  // Hanya mahasiswa pemilik yang boleh menambah versi.
  if (!thesis || user.role !== "MAHASISWA" || thesis.mahasiswaId !== user.id) {
    throw new UserError("Skripsi tidak ditemukan.");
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

async function readUploadedDocx(thesisId: string, uploadKey: string) {
  const bytes = await storage.download(uploadKey);
  const reason = rejectReason(bytes);
  if (reason) throw new UserError(reason);
  try {
    let saved = 0;
    // Gambar di atas batas jumlah menjadi tanda [Gambar] yang bisa diunggah ulang dari editor.
    return await parseDocx(bytes, { onImage: (image) => (saved++ < MAX_GAMBAR_PER_DOCX ? saveGambar(thesisId, image) : Promise.resolve(null)) });
  } catch (error) {
    if (error instanceof DocxError) throw new UserError(error.message);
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
    throw new UserError("File unggahan tidak dikenali.");
  }

  let paragraphs;
  try {
    paragraphs = await readUploadedDocx(thesisId, uploadKey);
  } catch (error) {
    await storage.remove(uploadKey).catch(() => {});
    throw error;
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        const nomor = await insertVersion(tx, {
          thesisId,
          sumber: "UPLOAD",
          catatan,
          paragraphs,
          fileKey: (nomor) => draftFileKey(thesisId, nomor),
        });

        // Dipindah paling akhir: jika gagal, versi di database ikut dibatalkan.
        // File lama di alamat ini pasti sisa percobaan gagal, karena nomornya belum dipakai.
        const fileKey = draftFileKey(thesisId, nomor);
        await storage.remove(fileKey);
        await storage.move(uploadKey, fileKey);
        return nomor;
      },
      { timeout: 30_000 },
    );
  } catch (error) {
    throw conflictAsUserError(error);
  }
}

export async function saveEditorVersion(
  user: SessionUser,
  input: {
    thesisId: string;
    baseNomor: number;
    catatan?: string;
    paragraphs: (ParsedParagraph & { fromId: string | null })[];
  },
) {
  const { thesisId, baseNomor, catatan, paragraphs } = input;
  await requireOwnThesis(user, thesisId);
  if (paragraphs.length === 0) throw new UserError("Draf masih kosong.");

  try {
    return await prisma.$transaction(
      (tx) => insertVersion(tx, { thesisId, sumber: "EDITOR", catatan, paragraphs, baseNomor }),
      { timeout: 30_000 },
    );
  } catch (error) {
    throw conflictAsUserError(error);
  }
}

function conflictAsUserError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return new UserError("Ada versi lain yang sedang disimpan. Coba lagi.");
  }
  return error;
}

/**
 * Menyimpan versi baru, memasangkan paragrafnya dengan versi sebelumnya, lalu
 * memindahkan item revisi ke paragraf pasangannya. Item yang paragrafnya
 * dihapus ditandai orphan dan tetap menunjuk paragraf lamanya.
 */
async function insertVersion(
  tx: Prisma.TransactionClient,
  input: {
    thesisId: string;
    sumber: VersionSource;
    catatan?: string;
    paragraphs: (ParsedParagraph & { fromId?: string | null })[];
    /** Versi yang dibuka editor; ditolak jika sudah ada versi yang lebih baru. */
    baseNomor?: number;
    fileKey?: (nomor: number) => string;
  },
) {
  const { thesisId } = input;
  const last = await tx.version.findFirst({
    where: { thesisId },
    orderBy: { nomor: "desc" },
    select: {
      id: true,
      nomor: true,
      paragraphs: { orderBy: { urutan: "asc" }, select: { id: true, bab: true, teks: true, hash: true, teksNormal: true } },
    },
  });
  if (input.baseNomor !== undefined && (last?.nomor ?? 0) !== input.baseNomor) {
    throw new UserError(
      `Sudah ada versi ${last?.nomor} yang lebih baru dari draf ini. Muat ulang editor sebelum menyimpan.`,
    );
  }

  const oldParas = last?.paragraphs ?? [];
  const prepared = input.paragraphs.map(({ bab, teks }) => {
    const teksNormal = normalizeText(plainText(teks));
    return { bab, teks, teksNormal, hash: hashText(teksNormal) };
  });
  const oldIndex = new Map(oldParas.map(({ id }, i) => [id, i]));
  const matches = matchParagraphs(
    oldParas,
    prepared,
    input.paragraphs.map(({ fromId }) => (fromId ? (oldIndex.get(fromId) ?? null) : null)),
  );

  const unchanged =
    input.sumber === "EDITOR" &&
    prepared.length === oldParas.length &&
    // Teks dibandingkan utuh, supaya perbaikan tanda baca atau huruf miring saja tetap bisa disimpan.
    prepared.every((p, i) => matches[i] === i && p.teks === oldParas[i].teks && p.bab === oldParas[i].bab);
  if (unchanged) throw new UserError(`Belum ada perubahan dibanding versi ${last?.nomor}.`);

  const nomor = (last?.nomor ?? 0) + 1;
  const version = await tx.version.create({
    data: {
      thesisId,
      nomor,
      sumber: input.sumber,
      fileKey: input.fileKey?.(nomor) ?? null,
      catatanMahasiswa: input.catatan || null,
    },
  });
  const created = await tx.paragraph.createManyAndReturn({
    data: prepared.map((paragraph, urutan) => {
      const match = matches[urutan];
      const old = match === null ? undefined : oldParas[match];
      return {
        versionId: version.id,
        urutan,
        ...paragraph,
        matchedFromId: old?.id ?? null,
        matchType: !old ? "NEW" : old.hash === paragraph.hash ? "UNCHANGED" : "MODIFIED",
      };
    }),
    select: { id: true, matchedFromId: true },
  });

  if (last) {
    const newIdOf = new Map(created.flatMap(({ id, matchedFromId }) => (matchedFromId ? [[matchedFromId, id]] : [])));
    const items = await tx.revisionItem.findMany({
      where: { thesisId, orphan: false, paragraph: { versionId: last.id } },
      select: { id: true, paragraphId: true },
    });
    const orphans = items.filter(({ paragraphId }) => !newIdOf.has(paragraphId)).map(({ id }) => id);
    if (orphans.length > 0) {
      await tx.revisionItem.updateMany({ where: { id: { in: orphans } }, data: { orphan: true } });
    }
    for (const { id, paragraphId } of items) {
      const target = newIdOf.get(paragraphId);
      if (target) await tx.revisionItem.update({ where: { id }, data: { paragraphId: target } });
    }
  }
  return nomor;
}

/** File asli untuk versi impor, atau file Word yang disusun dari paragraf untuk versi editor. */
export async function getVersionDownload(
  user: SessionUser,
  thesisId: string,
  nomor: number,
): Promise<{ url: string } | { bytes: Uint8Array } | null> {
  const version = await prisma.version.findUnique({
    where: { thesisId_nomor: { thesisId, nomor } },
    select: {
      id: true,
      fileKey: true,
      thesis: { select: { judul: true, mahasiswaId: true, dosenId: true, mahasiswa: { select: { nama: true, nimNidn: true } } } },
    },
  });
  if (!version || !canAccessThesis(user, version.thesis)) return null;
  if (version.fileKey) {
    return { url: await storage.createDownloadUrl(version.fileKey, `skripsi-v${nomor}.docx`) };
  }
  const paragraphs = await prisma.paragraph.findMany({
    where: { versionId: version.id },
    orderBy: { urutan: "asc" },
    select: { bab: true, teks: true },
  });
  const { judul, mahasiswa } = version.thesis;
  return {
    bytes: await buildDraftDocx(paragraphs, { judul, nama: mahasiswa.nama, nim: mahasiswa.nimNidn }, loadGambar(thesisId)),
  };
}
