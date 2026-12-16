import "server-only";
import type { SessionStatus } from "@/lib/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { canAccessThesis, type SessionUser } from "./access";
import { UserError } from "./errors";

const JAKARTA_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

/** Tanggal hari ini di Jakarta, format YYYY-MM-DD. */
export function todayInJakarta() {
  return JAKARTA_DATE.format(new Date());
}

/** Kolom @db.Date dibaca Prisma sebagai tengah malam UTC. */
export function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

const ACTIONS = {
  setujui: { dosenOnly: true, from: ["DIAJUKAN"], to: "DISETUJUI" },
  tolak: { dosenOnly: true, from: ["DIAJUKAN"], to: "DIBATALKAN" },
  batalkan: { dosenOnly: false, from: ["DIAJUKAN", "DISETUJUI"], to: "DIBATALKAN" },
  selesai: { dosenOnly: true, from: ["DISETUJUI"], to: "SELESAI" },
} as const satisfies Record<string, { dosenOnly: boolean; from: SessionStatus[]; to: SessionStatus }>;

export type SessionAction = keyof typeof ACTIONS;
export const SESSION_ACTIONS = Object.keys(ACTIONS) as SessionAction[];

export async function requestSession(
  user: SessionUser,
  input: { tanggal: string; slotMulai: string; slotSelesai: string },
) {
  const thesis = await prisma.thesis.findFirst({ where: { mahasiswaId: user.id }, select: { id: true } });
  if (!thesis || user.role !== "MAHASISWA") throw new UserError("Skripsimu belum terdaftar.");
  if (input.tanggal < todayInJakarta()) throw new UserError("Pilih tanggal hari ini atau sesudahnya.");
  if (input.slotSelesai <= input.slotMulai) throw new UserError("Jam selesai harus setelah jam mulai.");

  await prisma.session.create({
    data: {
      thesisId: thesis.id,
      tanggal: new Date(`${input.tanggal}T00:00:00Z`),
      slotMulai: input.slotMulai,
      slotSelesai: input.slotSelesai,
    },
  });
}

export async function updateSession(
  user: SessionUser,
  input: { sessionId: string; aksi: SessionAction; ringkasan?: string },
) {
  const session = await prisma.session.findUnique({
    where: { id: input.sessionId },
    select: { tanggal: true, thesis: { select: { mahasiswaId: true, dosenId: true } } },
  });
  const rule = ACTIONS[input.aksi];
  const isDosen = user.role === "DOSEN" && session?.thesis.dosenId === user.id;
  const isMahasiswa = user.role === "MAHASISWA" && session?.thesis.mahasiswaId === user.id;
  if (!session || !(isDosen || (isMahasiswa && !rule.dosenOnly))) {
    throw new UserError("Jadwal tidak ditemukan.");
  }
  if (input.aksi === "selesai") {
    if (!input.ringkasan) throw new UserError("Tulis ringkasan hasil bimbingan.");
    if (dateKey(session.tanggal) > todayInJakarta()) throw new UserError("Bimbingan ini belum berlangsung.");
  }

  const { count } = await prisma.session.updateMany({
    where: { id: input.sessionId, status: { in: [...rule.from] } },
    data: { status: rule.to, ...(input.aksi === "selesai" && { ringkasan: input.ringkasan }) },
  });
  if (count === 0) throw new UserError("Status jadwal ini sudah berubah. Muat ulang halaman.");
}

const sessionSelect = {
  id: true,
  tanggal: true,
  slotMulai: true,
  slotSelesai: true,
  status: true,
  ringkasan: true,
} as const;

export async function listSessionsForMahasiswa(user: SessionUser) {
  const thesis = await prisma.thesis.findFirst({
    where: { mahasiswaId: user.id },
    select: {
      id: true,
      dosen: { select: { nama: true } },
      sessions: { orderBy: [{ tanggal: "desc" }, { slotMulai: "desc" }], select: sessionSelect },
    },
  });
  return thesis;
}

/** Isi kartu bimbingan: identitas skripsi dan bimbingan yang sudah selesai, dari yang paling awal. */
export async function getGuidanceCard(user: SessionUser, thesisId: string) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    select: {
      id: true,
      judul: true,
      mahasiswaId: true,
      dosenId: true,
      mahasiswa: { select: { nama: true, nimNidn: true } },
      dosen: { select: { nama: true, nimNidn: true } },
      sessions: {
        where: { status: "SELESAI" },
        orderBy: [{ tanggal: "asc" }, { slotMulai: "asc" }],
        select: sessionSelect,
      },
    },
  });
  return thesis && canAccessThesis(user, thesis) ? thesis : null;
}

export function listSessionsForDosen(user: SessionUser) {
  return prisma.session.findMany({
    where: { thesis: { dosenId: user.id } },
    orderBy: [{ tanggal: "asc" }, { slotMulai: "asc" }],
    select: {
      ...sessionSelect,
      thesis: { select: { id: true, judul: true, mahasiswa: { select: { nama: true } } } },
    },
  });
}
