import "server-only";
import { prisma } from "@/lib/prisma";
import { canAccessThesis, type SessionUser } from "./access";
import { countItemsByStatus } from "./revision";

const latestVersion = {
  orderBy: { nomor: "desc" },
  take: 1,
  select: { nomor: true, uploadedAt: true },
} as const;

export function listThesesByMahasiswa(mahasiswaId: string) {
  return prisma.thesis.findMany({
    where: { mahasiswaId },
    select: {
      id: true,
      judul: true,
      status: true,
      dosen: { select: { nama: true } },
      versions: latestVersion,
    },
  });
}

export function listThesesByDosen(dosenId: string) {
  return prisma.thesis.findMany({
    where: { dosenId },
    select: {
      id: true,
      judul: true,
      status: true,
      mahasiswa: { select: { nama: true, nimNidn: true } },
      versions: latestVersion,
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
          revisionItems: {
            orderBy: { id: "asc" },
            select: {
              id: true,
              kutipan: true,
              komentar: true,
              status: true,
              // Catatan dari klaim terakhir, ditampilkan ke dosen.
              events: {
                where: { aksi: "DIKLAIM" },
                orderBy: { createdAt: "desc" },
                take: 1,
                select: { catatan: true },
              },
            },
          },
        },
      },
    },
  });
  return version ? { thesis, version } : null;
}
