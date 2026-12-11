import "server-only";
import { prisma } from "@/lib/prisma";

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
