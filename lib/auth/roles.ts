import type { Role } from "@/lib/generated/prisma/enums";

export const ROLE_HOME = {
  MAHASISWA: "/mahasiswa",
  DOSEN: "/dosen",
  ADMIN: "/admin",
} as const satisfies Record<Role, string>;

export const ROLE_LABEL: Record<Role, string> = {
  MAHASISWA: "Mahasiswa",
  DOSEN: "Dosen pembimbing",
  ADMIN: "Admin prodi",
};
