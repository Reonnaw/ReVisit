import "server-only";
import { prisma } from "@/lib/prisma";
import { canClaim, CLAIMABLE_STATUSES } from "@/lib/revision/status";
import type { SessionUser } from "./access";
import { UserError } from "./errors";

export async function createRevisionItem(
  user: SessionUser,
  input: { paragraphId: string; kutipan: string; komentar: string },
) {
  const paragraph = await prisma.paragraph.findUnique({
    where: { id: input.paragraphId },
    select: {
      teks: true,
      versionId: true,
      version: { select: { nomor: true, thesisId: true, thesis: { select: { dosenId: true } } } },
    },
  });
  // Hanya dosen pembimbing skripsi ini yang boleh memberi komentar.
  if (!paragraph || user.role !== "DOSEN" || paragraph.version.thesis.dosenId !== user.id) {
    throw new UserError("Paragraf tidak ditemukan.");
  }

  const { nomor, thesisId } = paragraph.version;
  const newerVersions = await prisma.version.count({ where: { thesisId, nomor: { gt: nomor } } });
  if (newerVersions > 0) {
    throw new UserError("Komentar hanya bisa diberikan pada versi terbaru.");
  }
  if (!paragraph.teks.includes(input.kutipan)) {
    throw new UserError("Kutipan tidak ditemukan di paragraf ini. Blok ulang teksnya.");
  }

  // Nested create berjalan dalam satu transaksi: item dan event-nya tersimpan bersama.
  await prisma.revisionItem.create({
    data: {
      thesisId,
      paragraphId: input.paragraphId,
      kutipan: input.kutipan,
      komentar: input.komentar,
      versiDibuat: nomor,
      events: { create: { aktorId: user.id, aksi: "DIBUAT", versionId: paragraph.versionId } },
    },
  });
  return { thesisId };
}

export async function claimRevisionItem(user: SessionUser, input: { itemId: string; catatan?: string }) {
  const item = await prisma.revisionItem.findUnique({
    where: { id: input.itemId },
    select: {
      status: true,
      thesisId: true,
      thesis: {
        select: {
          mahasiswaId: true,
          versions: { orderBy: { nomor: "desc" }, take: 1, select: { id: true } },
        },
      },
    },
  });
  if (!item || user.role !== "MAHASISWA" || item.thesis.mahasiswaId !== user.id) {
    throw new UserError("Item revisi tidak ditemukan.");
  }
  if (!canClaim(item.status)) {
    throw new UserError("Item ini sudah diklaim atau sudah diterima.");
  }

  const [latest] = item.thesis.versions;
  await prisma.$transaction(async (tx) => {
    // Syarat status di WHERE mencegah klaim ganda jika tombol ditekan dua kali.
    const { count } = await tx.revisionItem.updateMany({
      where: { id: input.itemId, status: { in: CLAIMABLE_STATUSES } },
      data: { status: "DIKLAIM" },
    });
    if (count === 0) throw new UserError("Item ini sudah diklaim.");

    await tx.revisionEvent.create({
      data: {
        itemId: input.itemId,
        aktorId: user.id,
        aksi: "DIKLAIM",
        catatan: input.catatan || null,
        versionId: latest.id,
      },
    });
  });
  return { thesisId: item.thesisId };
}

export async function countItemsByStatus(thesisId: string) {
  const groups = await prisma.revisionItem.groupBy({
    by: ["status"],
    where: { thesisId },
    _count: true,
  });
  return Object.fromEntries(groups.map((group) => [group.status, group._count]));
}
