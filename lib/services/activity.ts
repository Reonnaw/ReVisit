import "server-only";
import type { RevisionAction } from "@/lib/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "./access";

const TEKS: Record<RevisionAction, string> = {
  DIBUAT: "menulis catatan baru",
  DIKLAIM: "menandai catatan sudah diperbaiki",
  DITERIMA: "menerima perbaikanmu",
  DITOLAK: "mengembalikan perbaikanmu",
};

export type Activity = { id: string; at: Date; siapa: string; teks: string; kutipan: string | null; href: string };

/** Kabar terbaru dari pihak lain: versi baru dan catatan di skripsi yang diikuti pengguna ini. */
export async function listActivity(user: SessionUser, take = 6): Promise<Activity[]> {
  const thesis = user.role === "DOSEN" ? { dosenId: user.id } : { mahasiswaId: user.id };
  const [events, versions] = await Promise.all([
    prisma.revisionEvent.findMany({
      where: { aktorId: { not: user.id }, item: { thesis } },
      orderBy: { createdAt: "desc" },
      take,
      select: {
        id: true,
        aksi: true,
        createdAt: true,
        aktor: { select: { nama: true } },
        item: { select: { id: true, komentar: true, thesisId: true } },
      },
    }),
    // Versi selalu dikirim mahasiswa, jadi hanya menjadi kabar bagi dosen.
    user.role === "DOSEN"
      ? prisma.version.findMany({
          where: { thesis },
          orderBy: { uploadedAt: "desc" },
          take,
          select: { id: true, nomor: true, uploadedAt: true, thesisId: true, thesis: { select: { mahasiswa: { select: { nama: true } } } } },
        })
      : [],
  ]);

  return [
    ...events.map(({ id, aksi, createdAt, aktor, item }) => ({
      id,
      at: createdAt,
      siapa: aktor.nama,
      teks: TEKS[aksi],
      kutipan: item.komentar,
      href: `/skripsi/${item.thesisId}/revisi/${item.id}`,
    })),
    ...versions.map(({ id, nomor, uploadedAt, thesisId, thesis }) => ({
      id,
      at: uploadedAt,
      siapa: thesis.mahasiswa.nama,
      teks: `mengirim versi ${nomor}`,
      kutipan: null,
      href: `/skripsi/${thesisId}/versi/${nomor}${nomor > 1 ? "/perubahan" : ""}`,
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, take);
}
