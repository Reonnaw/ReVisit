import type { RevisionStatus, ThesisStatus } from "@/lib/generated/prisma/enums";

export type NextStep = { text: string; action: string; href: string };

/** Satu saran yang paling perlu dikerjakan mahasiswa sekarang, dari keadaan skripsinya. */
export function nextStepForMahasiswa(input: {
  thesisId: string;
  status: ThesisStatus;
  latestNomor: number | null;
  counts: Partial<Record<RevisionStatus, number>>;
}): NextStep {
  const { thesisId, status, latestNomor, counts } = input;
  if (latestNomor === null) {
    return { text: "Belum ada draf. Kirim draf pertamamu agar dosen bisa mulai memberi catatan.", action: "Kirim draf pertama", href: `/skripsi/${thesisId}` };
  }
  const versi = `/skripsi/${thesisId}/versi/${latestNomor}`;
  if (counts.DITOLAK) {
    return { text: `${counts.DITOLAK} perbaikan dikembalikan dosen karena belum sesuai.`, action: "Lihat catatan dosen", href: versi };
  }
  if (counts.TERBUKA) {
    return { text: `${counts.TERBUKA} catatan dosen menunggu perbaikanmu.`, action: "Mulai perbaiki", href: versi };
  }
  if (counts.DIKLAIM) {
    return { text: `${counts.DIKLAIM} perbaikanmu sedang menunggu tinjauan dosen.`, action: "Lihat klaimmu", href: `${versi}/perubahan` };
  }
  if (status !== "BIMBINGAN") {
    return { text: "Skripsimu sudah ACC. Latih jawabanmu sebelum ujian.", action: "Buka latihan sempro", href: "/mahasiswa/latihan" };
  }
  return { text: "Semua catatan sudah beres. Ajukan bimbingan untuk membahas bagian berikutnya.", action: "Ajukan jadwal", href: "/mahasiswa/jadwal" };
}
