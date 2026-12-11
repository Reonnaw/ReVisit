import "server-only";
import { compare } from "bcryptjs";
import type { LoginInput } from "@/lib/auth/schema";
import { prisma } from "@/lib/prisma";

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
