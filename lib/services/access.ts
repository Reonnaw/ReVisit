import type { Role } from "@/lib/generated/prisma/enums";

export type SessionUser = { id: string; role: Role };

export function canAccessThesis(user: SessionUser, thesis: { mahasiswaId: string; dosenId: string }) {
  if (user.role === "ADMIN") return true;
  if (user.role === "DOSEN") return thesis.dosenId === user.id;
  return thesis.mahasiswaId === user.id;
}
