import "server-only";
import { compare, hash } from "bcryptjs";
import type { LoginInput } from "@/lib/auth/schema";
import { isLockedDemoAccount } from "@/lib/demo";
import { Prisma } from "@/lib/generated/prisma/client";
import type { Role } from "@/lib/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "./access";
import { UserError } from "./errors";

// Hash acak yang tidak cocok dengan kata sandi mana pun.
const DUMMY_HASH = "$2b$10$/wJGrxZGh8kLnK.pzoE95eiI1HhQewrOzIHTxaWGFiyPpuGDEkMny";

export async function verifyCredentials({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Tetap membandingkan walau email tidak terdaftar, supaya lama respons
  // tidak membocorkan email mana yang punya akun.
  const valid = await compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) return null;

  return { id: user.id, name: user.nama, email: user.email, role: user.role };
}

export function listUsers() {
  return prisma.user.findMany({
    select: { id: true, nama: true, email: true, role: true, nimNidn: true },
    orderBy: [{ role: "asc" }, { nama: "asc" }],
  });
}

/** Menjalankan penyimpanan akun; email atau NIM/NIDN ganda menjadi pesan yang bisa dibaca admin. */
async function saveUnique(save: () => Promise<unknown>) {
  try {
    await save();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new UserError("Email atau NIM/NIDN ini sudah dipakai akun lain.");
    }
    throw error;
  }
}

export async function createUser(
  user: SessionUser,
  input: { nama: string; email: string; nimNidn: string; role: Role; password: string },
) {
  if (user.role !== "ADMIN") throw new UserError("Hanya admin prodi yang bisa menambah akun.");
  const { password, ...data } = input;
  const passwordHash = await hash(password, 10);
  await saveUnique(() => prisma.user.create({ data: { ...data, passwordHash } }));
}

const DEMO_LOCKED = "Akun contoh dikunci di situs demo, supaya pengunjung berikutnya tetap bisa masuk.";

/** Peran tidak bisa diubah karena skripsi, catatan, dan jadwal akun itu bergantung padanya. */
export async function updateUser(
  user: SessionUser,
  input: { id: string; nama: string; email: string; nimNidn: string; password?: string },
) {
  if (user.role !== "ADMIN") throw new UserError("Hanya admin prodi yang bisa mengubah akun.");
  const { id, password, ...data } = input;
  const passwordHash = password ? await hash(password, 10) : undefined;
  const target = await prisma.user.findUnique({ where: { id }, select: { email: true } });
  if (!target) throw new UserError("Akun tidak ditemukan.");
  if (isLockedDemoAccount(target.email)) throw new UserError(DEMO_LOCKED);
  await saveUnique(() => prisma.user.update({ where: { id }, data: { ...data, passwordHash } }));
}

export async function changePassword(user: SessionUser, input: { lama: string; baru: string }) {
  const { email, passwordHash } = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { email: true, passwordHash: true },
  });
  if (isLockedDemoAccount(email)) throw new UserError(DEMO_LOCKED);
  if (!(await compare(input.lama, passwordHash))) throw new UserError("Kata sandi lama tidak cocok.");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hash(input.baru, 10) } });
}

/** Pilihan untuk form skripsi: mahasiswa yang belum punya skripsi, dan semua dosen. */
export async function listThesisCandidates() {
  const select = { id: true, nama: true, nimNidn: true } as const;
  const [mahasiswa, dosen] = await Promise.all([
    prisma.user.findMany({ where: { role: "MAHASISWA", skripsi: { none: {} } }, select, orderBy: { nama: "asc" } }),
    prisma.user.findMany({ where: { role: "DOSEN" }, select, orderBy: { nama: "asc" } }),
  ]);
  return { mahasiswa, dosen };
}
