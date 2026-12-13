import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { Role } from "@/lib/generated/prisma/enums";
import { ROLE_HOME } from "./roles";

export async function requireUser() {
  // Auth.js membuat nilai acak saat membaca sesi, yang dilarang saat prerender.
  await io();
  const session = await auth();
  if (!session) redirect("/masuk");
  return session.user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}
