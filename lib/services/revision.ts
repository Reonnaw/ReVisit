import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { RevisionAction, RevisionStatus } from "@/lib/generated/prisma/enums";
import { canClaim, CLAIMABLE_STATUSES } from "@/lib/revision/status";
import { plainText } from "@/lib/skripsi/format";
import { canAccessThesis, type SessionUser } from "./access";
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
  if (!plainText(paragraph.teks).replace(/\s+/g, " ").includes(input.kutipan)) {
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

// Hanya catatan yang belum ditanggapi mahasiswa; setelah diklaim, riwayatnya harus tetap utuh.
const LOCKED_MESSAGE = "Catatan ini sudah ditanggapi mahasiswa, jadi tidak bisa diubah lagi.";

async function requireOwnItem(user: SessionUser, itemId: string) {
  const item = await prisma.revisionItem.findUnique({
    where: { id: itemId },
    select: { thesisId: true, thesis: { select: { dosenId: true } } },
  });
  if (!item || user.role !== "DOSEN" || item.thesis.dosenId !== user.id) {
    throw new UserError("Item revisi tidak ditemukan.");
  }
  return { thesisId: item.thesisId };
}

export async function updateRevisionItem(user: SessionUser, input: { itemId: string; komentar: string }) {
  const item = await requireOwnItem(user, input.itemId);
  const { count } = await prisma.revisionItem.updateMany({
    where: { id: input.itemId, status: "TERBUKA" },
    data: { komentar: input.komentar },
  });
  if (count === 0) throw new UserError(LOCKED_MESSAGE);
  return item;
}

export async function deleteRevisionItem(user: SessionUser, input: { itemId: string }) {
  const item = await requireOwnItem(user, input.itemId);
  await prisma.$transaction(async (tx) => {
    await tx.revisionEvent.deleteMany({ where: { itemId: input.itemId, item: { status: "TERBUKA" } } });
    // Jika mahasiswa mengklaim di saat yang sama, count 0 membatalkan seluruh transaksi.
    const { count } = await tx.revisionItem.deleteMany({ where: { id: input.itemId, status: "TERBUKA" } });
    if (count === 0) throw new UserError(LOCKED_MESSAGE);
  });
  return item;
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

export async function reviewRevisionItem(
  user: SessionUser,
  input: { itemId: string; keputusan: "DITERIMA" | "DITOLAK"; catatan?: string },
) {
  const item = await prisma.revisionItem.findUnique({
    where: { id: input.itemId },
    select: {
      thesisId: true,
      thesis: {
        select: {
          dosenId: true,
          versions: { orderBy: { nomor: "desc" }, take: 1, select: { id: true } },
        },
      },
    },
  });
  if (!item || user.role !== "DOSEN" || item.thesis.dosenId !== user.id) {
    throw new UserError("Item revisi tidak ditemukan.");
  }
  if (input.keputusan === "DITOLAK" && !input.catatan) {
    throw new UserError("Tulis apa yang masih perlu diperbaiki.");
  }

  const [latest] = item.thesis.versions;
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.revisionItem.updateMany({
      where: { id: input.itemId, status: "DIKLAIM" },
      data: { status: input.keputusan },
    });
    if (count === 0) throw new UserError("Item ini sudah ditinjau atau belum diklaim mahasiswa.");

    await tx.revisionEvent.create({
      data: {
        itemId: input.itemId,
        aktorId: user.id,
        aksi: input.keputusan,
        catatan: input.catatan || null,
        versionId: latest.id,
      },
    });
  });
  return { thesisId: item.thesisId };
}

/** Item revisi beserta seluruh event-nya. Null jika tidak ada atau bukan skripsi yang boleh diakses. */
export async function getItemHistory(user: SessionUser, thesisId: string, itemId: string) {
  const item = await prisma.revisionItem.findFirst({
    where: { id: itemId, thesisId },
    select: {
      id: true,
      kutipan: true,
      komentar: true,
      status: true,
      orphan: true,
      versiDibuat: true,
      thesis: { select: { mahasiswaId: true, dosenId: true } },
      paragraph: { select: { bab: true, teks: true, version: { select: { nomor: true } } } },
      events: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          aksi: true,
          catatan: true,
          createdAt: true,
          aktor: { select: { nama: true } },
          version: { select: { nomor: true } },
        },
      },
    },
  });
  if (!item || !canAccessThesis(user, item.thesis)) return null;
  return item;
}

/** Kolom item revisi yang ditampilkan di penampil draf dan editor. */
export const itemViewSelect = {
  id: true,
  kutipan: true,
  komentar: true,
  status: true,
  versiDibuat: true,
  events: {
    where: { aksi: { in: ["DIKLAIM", "DITOLAK"] } },
    orderBy: { createdAt: "desc" },
    select: { aksi: true, catatan: true, version: { select: { nomor: true } } },
  },
} satisfies Prisma.RevisionItemSelect;

export function toItemView({
  events,
  ...item
}: {
  id: string;
  kutipan: string;
  komentar: string;
  status: RevisionStatus;
  versiDibuat: number;
  events: { aksi: RevisionAction; catatan: string | null; version: { nomor: number } }[];
}) {
  const ditolak = events.find((event) => event.aksi === "DITOLAK");
  return {
    ...item,
    catatanKlaim: events.find((event) => event.aksi === "DIKLAIM")?.catatan ?? null,
    catatanDosen: item.status === "DITOLAK" ? (ditolak?.catatan ?? null) : null,
    /** Versi tempat perbaikan mulai dihitung: saat komentar dibuat, atau saat terakhir dikembalikan. */
    dasarNomor: ditolak?.version.nomor ?? item.versiDibuat,
  };
}

export type ItemView = ReturnType<typeof toItemView>;

/**
 * Item yang diklaim selesai, beserta teks paragrafnya saat komentar dibuat atau
 * terakhir dikembalikan. Dari situ dosen melihat apa yang benar-benar berubah.
 */
export async function listClaimedItems(thesisId: string) {
  const items = await prisma.revisionItem.findMany({
    where: { thesisId, status: "DIKLAIM" },
    orderBy: { id: "asc" },
    select: {
      id: true,
      kutipan: true,
      komentar: true,
      orphan: true,
      paragraph: { select: { id: true, bab: true, teks: true, hash: true } },
      events: {
        orderBy: { createdAt: "desc" },
        select: { aksi: true, catatan: true, version: { select: { nomor: true } } },
      },
    },
  });

  const targets = items.map(({ id, paragraph, events }) => ({
    key: id,
    paragraphId: paragraph.id,
    nomor: events.find(({ aksi }) => aksi === "DIBUAT" || aksi === "DITOLAK")?.version.nomor ?? 0,
  }));
  const baselines = await paragraphsAtVersion(targets);

  return items.map(({ id, kutipan, komentar, orphan, paragraph, events }, i) => {
    const baseline = baselines.get(id) ?? null;
    return {
      id,
      kutipan,
      komentar,
      orphan,
      bab: paragraph.bab,
      teks: plainText(paragraph.teks),
      catatanKlaim: events.find(({ aksi }) => aksi === "DIKLAIM")?.catatan ?? null,
      baselineNomor: targets[i].nomor,
      baselineTeks: baseline ? plainText(baseline.teks) : null,
      unchanged: !orphan && baseline?.teks === paragraph.teks,
    };
  });
}

/**
 * Menelusuri pasangan paragraf ke belakang sampai versi `nomor`. Satu query per
 * langkah versi, bukan per item. Null jika rantainya putus (paragraf baru).
 */
export async function paragraphsAtVersion(targets: { key: string; paragraphId: string; nomor: number }[]) {
  const found = new Map<string, { teks: string; hash: string } | null>();
  let pending = targets.map((target) => ({ ...target, current: target.paragraphId }));
  while (pending.length > 0) {
    const rows = await prisma.paragraph.findMany({
      where: { id: { in: [...new Set(pending.map(({ current }) => current))] } },
      select: { id: true, teks: true, hash: true, matchedFromId: true, version: { select: { nomor: true } } },
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    const next: typeof pending = [];
    for (const target of pending) {
      const row = byId.get(target.current);
      if (row && row.version.nomor <= target.nomor) found.set(target.key, row);
      else if (row?.matchedFromId) next.push({ ...target, current: row.matchedFromId });
      else found.set(target.key, null);
    }
    pending = next;
  }
  return found;
}
