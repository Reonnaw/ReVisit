import "server-only";
import { compare, hash } from "bcryptjs";
import type { LoginInput } from "@/lib/auth/schema";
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

export async function createUser(
  user: SessionUser,
  input: { nama: string; email: string; nimNidn: string; role: Role; password: string },
) {
  if (user.role !== "ADMIN") throw new UserError("Hanya admin prodi yang bisa menambah akun.");
  const { password, ...data } = input;
  try {
    await prisma.user.create({ data: { ...data, passwordHash: await hash(password, 10) } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new UserError("Email atau NIM/NIDN ini sudah dipakai akun lain.");
    }
    throw error;
  }
}

/** Pilihan untuk form pendaftaran skripsi: mahasiswa yang belum punya skripsi, dan semua dosen. */
export async function listThesisCandidates() {
  const select = { id: true, nama: true, nimNidn: true } as const;
  const [mahasiswa, dosen] = await Promise.all([
    prisma.user.findMany({ where: { role: "MAHASISWA", skripsi: { none: {} } }, select, orderBy: { nama: "asc" } }),
    prisma.user.findMany({ where: { role: "DOSEN" }, select, orderBy: { nama: "asc" } }),
  ]);
  return { mahasiswa, dosen };
}
