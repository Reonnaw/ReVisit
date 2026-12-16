import "server-only";
import type { ThesisStatus } from "@/lib/generated/prisma/enums";
import { buildChangeRows } from "@/lib/matching/changes";
import { prisma } from "@/lib/prisma";
import { canAccessThesis, type SessionUser } from "./access";
import { UserError } from "./errors";
import { syncCards } from "./practice";
import { todayInJakarta } from "./session";
import { diffWords } from "@/lib/matching/diff";
import { plainText } from "@/lib/skripsi/format";
import { countItemsByStatus, itemViewSelect, listClaimedItems, paragraphsAtVersion, toItemView } from "./revision";

/** Versi terbaru beserta kegiatan terakhir pihak lain di versi itu, untuk tanda "baru" di dashboard. */
const latestVersion = (viewerId: string) =>
  ({
    orderBy: { nomor: "desc" },
    take: 1,
    select: {
      nomor: true,
      uploadedAt: true,
      revisionEvents: {
        where: { aktorId: { not: viewerId } },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { createdAt: true },
      },
    },
  }) as const;

/** Skripsi mahasiswa untuk dashboard: jumlah catatan per status dan jadwal terdekat yang belum lewat. */
export async function listThesesByMahasiswa(mahasiswaId: string) {
  const theses = await prisma.thesis.findMany({
    where: { mahasiswaId },
    select: {
      id: true,
      judul: true,
      status: true,
      dosen: { select: { nama: true } },
      versions: latestVersion(mahasiswaId),
      sessions: {
        where: { status: { in: ["DIAJUKAN", "DISETUJUI"] }, tanggal: { gte: new Date(`${todayInJakarta()}T00:00:00Z`) } },
        orderBy: [{ tanggal: "asc" }, { slotMulai: "asc" }],
        take: 1,
        select: { tanggal: true, slotMulai: true, slotSelesai: true, status: true },
      },
    },
  });
  return Promise.all(theses.map(async (thesis) => ({ ...thesis, itemCounts: await countItemsByStatus(thesis.id) })));
}

export function listThesesByDosen(dosenId: string) {
  return prisma.thesis.findMany({
    where: { dosenId },
    select: {
      id: true,
      judul: true,
      status: true,
      mahasiswa: { select: { nama: true, nimNidn: true } },
      versions: latestVersion(dosenId),
      _count: {
        select: {
          revisionItems: { where: { status: "DIKLAIM" } },
          sessions: { where: { status: "DIAJUKAN" } },
        },
      },
    },
    orderBy: { mahasiswa: { nama: "asc" } },
  });
}

export async function getThesisDetail(user: SessionUser, thesisId: string) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    select: {
      id: true,
      judul: true,
      status: true,
      mahasiswaId: true,
      dosenId: true,
      mahasiswa: { select: { nama: true, nimNidn: true } },
      dosen: { select: { nama: true } },
      versions: {
        orderBy: { nomor: "desc" },
        select: {
          nomor: true,
          sumber: true,
          fileKey: true,
          uploadedAt: true,
          catatanMahasiswa: true,
          _count: { select: { paragraphs: true } },
        },
      },
    },
  });
  if (!thesis || !canAccessThesis(user, thesis)) return null;
  return { ...thesis, itemCounts: await countItemsByStatus(thesisId) };
}

export async function getVersionForViewer(user: SessionUser, thesisId: string, nomor: number) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    select: {
      id: true,
      judul: true,
      mahasiswaId: true,
      dosenId: true,
      versions: { orderBy: { nomor: "asc" }, select: { nomor: true } },
    },
  });
  if (!thesis || !canAccessThesis(user, thesis)) return null;

  const version = await prisma.version.findUnique({
    where: { thesisId_nomor: { thesisId, nomor } },
    select: {
      nomor: true,
      sumber: true,
      fileKey: true,
      uploadedAt: true,
      catatanMahasiswa: true,
      paragraphs: {
        orderBy: { urutan: "asc" },
        select: {
          id: true,
          bab: true,
          teks: true,
          hash: true,
          revisionItems: { orderBy: { id: "asc" }, select: itemViewSelect },
        },
      },
    },
  });
  if (!version) return null;

  // Item yang paragrafnya sudah dihapus hanya ditampilkan di versi terbaru.
  const orphanItems =
    version.nomor === thesis.versions.at(-1)?.nomor
      ? await prisma.revisionItem.findMany({
          where: { thesisId, orphan: true, status: { not: "DITERIMA" } },
          orderBy: { id: "asc" },
          select: itemViewSelect,
        })
      : [];

  // Perubahan paragraf sejak dikomentari, supaya dosen dan mahasiswa langsung melihat apakah sudah dikerjakan.
  const targets = version.paragraphs.flatMap((paragraph) =>
    paragraph.revisionItems
      .map(toItemView)
      .filter(({ dasarNomor }) => dasarNomor < version.nomor)
      .map(({ id, dasarNomor }) => ({ key: id, paragraphId: paragraph.id, nomor: dasarNomor })),
  );
  const baselines = await paragraphsAtVersion(targets);

  return {
    thesis,
    version: {
      ...version,
      paragraphs: version.paragraphs.map(({ revisionItems, hash, ...paragraph }) => ({
        ...paragraph,
        items: revisionItems.map((raw) => {
          const item = toItemView(raw);
          const baseline = baselines.get(item.id);
          if (!baseline) return { ...item, sejak: null };
          // Hanya format huruf yang berubah jika kata-katanya sama persis.
          const parts = baseline.teks === paragraph.teks ? null : diffWords(plainText(baseline.teks), plainText(paragraph.teks));
          const berubah = !parts ? "tidak" : baseline.hash === hash && parts.every(({ type }) => type === "same") ? "format" : "teks";
          const sejak = { nomor: item.dasarNomor, berubah: berubah as "tidak" | "format" | "teks", parts };
          return { ...item, sejak };
        }),
      })),
    },
    orphanItems: orphanItems.map((raw) => ({ ...toItemView(raw), sejak: null })),
  };
}

/** Perubahan dari versi sebelumnya, ditambah antrean klaim jika ini versi terbaru. */
export async function getVersionChanges(user: SessionUser, thesisId: string, nomor: number) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    select: {
      id: true,
      judul: true,
      mahasiswaId: true,
      dosenId: true,
      versions: { orderBy: { nomor: "asc" }, select: { nomor: true } },
    },
  });
  if (!thesis || !canAccessThesis(user, thesis)) return null;

  const paragraphs = { orderBy: { urutan: "asc" }, select: { id: true, bab: true, teks: true, matchedFromId: true } } as const;
  const [version, previous] = await Promise.all([
    prisma.version.findUnique({
      where: { thesisId_nomor: { thesisId, nomor } },
      select: { nomor: true, sumber: true, uploadedAt: true, catatanMahasiswa: true, paragraphs },
    }),
    prisma.version.findUnique({ where: { thesisId_nomor: { thesisId, nomor: nomor - 1 } }, select: { paragraphs } }),
  ]);
  if (!version) return null;

  const isLatest = nomor === thesis.versions.at(-1)?.nomor;
  const { paragraphs: current, ...info } = version;
  return {
    thesis,
    version: info,
    isLatest,
    rows: previous
      ? buildChangeRows(
          previous.paragraphs,
          current.map(({ matchedFromId, ...paragraph }) => ({ ...paragraph, fromId: matchedFromId })),
        )
      : null,
    claimed: isLatest ? await listClaimedItems(thesisId) : [],
  };
}

/** Isi versi terbaru untuk editor. Hanya mahasiswa pemilik yang boleh membuka editor. */
export async function getEditorData(user: SessionUser, thesisId: string) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    select: { id: true, judul: true, mahasiswaId: true, mahasiswa: { select: { nama: true, nimNidn: true } } },
  });
  if (!thesis || user.role !== "MAHASISWA" || thesis.mahasiswaId !== user.id) return null;

  const latest = await prisma.version.findFirst({
    where: { thesisId },
    orderBy: { nomor: "desc" },
    select: {
      nomor: true,
      paragraphs: {
        orderBy: { urutan: "asc" },
        select: {
          id: true,
          bab: true,
          teks: true,
          revisionItems: { orderBy: { id: "asc" }, select: itemViewSelect },
        },
      },
    },
  });
  // Nomor dihitung bersama komentar yang sudah diterima, supaya sama dengan nomor di halaman versi.
  let nomor = 0;
  return {
    thesis,
    baseNomor: latest?.nomor ?? 0,
    paragraphs: (latest?.paragraphs ?? []).map(({ revisionItems, ...paragraph }) => ({
      ...paragraph,
      items: revisionItems
        .map((raw) => ({ ...toItemView(raw), nomor: ++nomor }))
        .filter(({ status }) => status !== "DITERIMA"),
    })),
  };
}

export async function setThesisStatus(user: SessionUser, input: { thesisId: string; status: ThesisStatus }) {
  const thesis = await prisma.thesis.findUnique({ where: { id: input.thesisId }, select: { dosenId: true } });
  if (!thesis || user.role !== "DOSEN" || thesis.dosenId !== user.id) {
    throw new UserError("Skripsi tidak ditemukan.");
  }
  await prisma.thesis.update({ where: { id: input.thesisId }, data: { status: input.status } });
  // Setelah ACC, skripsi dan catatan revisinya langsung menjadi kartu latihan.
  if (input.status !== "BIMBINGAN") await syncCards(input.thesisId);
}

export function listAllTheses() {
  return prisma.thesis.findMany({
    select: {
      id: true,
      judul: true,
      status: true,
      dosenId: true,
      mahasiswa: { select: { nama: true, nimNidn: true } },
      dosen: { select: { nama: true } },
    },
    orderBy: { mahasiswa: { nama: "asc" } },
  });
}

/** Mengganti pembimbing memindahkan seluruh akses: catatan dan jadwal lama ikut ke dosen yang baru. */
export async function updateThesis(user: SessionUser, input: { id: string; judul: string; dosenId: string }) {
  if (user.role !== "ADMIN") throw new UserError("Hanya admin prodi yang bisa mengubah skripsi.");
  const { id, ...data } = input;
  const dosen = await prisma.user.findUnique({ where: { id: input.dosenId }, select: { role: true } });
  if (dosen?.role !== "DOSEN") throw new UserError("Pilih dosen pembimbing dari daftar.");
  const { count } = await prisma.thesis.updateMany({ where: { id }, data });
  if (count === 0) throw new UserError("Skripsi tidak ditemukan.");
}

export async function createThesis(
  user: SessionUser,
  input: { judul: string; mahasiswaId: string; dosenId: string },
) {
  if (user.role !== "ADMIN") throw new UserError("Hanya admin prodi yang bisa mendaftarkan skripsi.");
  const [mahasiswa, dosen] = await Promise.all([
    prisma.user.findUnique({ where: { id: input.mahasiswaId }, select: { role: true, _count: { select: { skripsi: true } } } }),
    prisma.user.findUnique({ where: { id: input.dosenId }, select: { role: true } }),
  ]);
  if (mahasiswa?.role !== "MAHASISWA") throw new UserError("Pilih mahasiswa dari daftar.");
  if (dosen?.role !== "DOSEN") throw new UserError("Pilih dosen pembimbing dari daftar.");
  // Setiap mahasiswa punya satu skripsi; jadwal dan latihan bergantung pada itu.
  if (mahasiswa._count.skripsi > 0) throw new UserError("Mahasiswa ini sudah punya skripsi terdaftar.");
  await prisma.thesis.create({ data: input });
}
