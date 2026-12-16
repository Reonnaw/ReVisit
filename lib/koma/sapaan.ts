import type { RevisionStatus, ThesisStatus } from "@/lib/generated/prisma/enums";

export type Suasana = "tenang" | "senang" | "menemani";

/** Suasana dan kalimat Koma mengikuti keadaan skripsi. Koma menemani, tidak pernah menyindir atau menagih. */
export function sapaanKoma(input: {
  status: ThesisStatus;
  latestNomor: number | null;
  counts: Partial<Record<RevisionStatus, number>>;
}): { suasana: Suasana; teks: string } {
  const { status, latestNomor, counts } = input;
  const perluDikerjakan = (counts.TERBUKA ?? 0) + (counts.DITOLAK ?? 0);

  if (latestNomor === null) return { suasana: "tenang", teks: "Kertasnya masih kosong. Satu paragraf dulu juga boleh." };
  if (perluDikerjakan === 1) return { suasana: "menemani", teks: "Tinggal satu catatan. Aku temani." };
  if (perluDikerjakan > 1) {
    return { suasana: "menemani", teks: `Ada ${perluDikerjakan} catatan. Kerjakan satu dulu, aku temani.` };
  }
  if (counts.DIKLAIM) return { suasana: "tenang", teks: "Perbaikanmu sedang dibaca dosen. Aku jaga kertasnya." };
  if (status !== "BIMBINGAN") return { suasana: "senang", teks: "Sudah ACC! Belum titik, baru koma." };
  if (counts.DITERIMA) return { suasana: "senang", teks: "Semua catatan sudah diterima. Istirahat sebentar, yuk." };
  return { suasana: "tenang", teks: "Belum ada catatan. Aku duduk di sini dulu, ya." };
}
