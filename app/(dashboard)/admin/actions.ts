"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { newPasswordSchema } from "@/lib/auth/schema";
import { createThesis, updateThesis } from "@/lib/services/thesis";
import { createUser, updateUser } from "@/lib/services/user";

const idSchema = z.string().min(1).max(64);

const userSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 huruf.").max(100),
  email: z.string().trim().toLowerCase().pipe(z.email("Email tidak valid.")),
  nimNidn: z.string().trim().regex(/^[A-Za-z0-9]{3,30}$/, "NIM/NIDN hanya huruf dan angka, 3 sampai 30 karakter."),
  role: z.enum(["MAHASISWA", "DOSEN", "ADMIN"], "Pilih peran."),
  password: newPasswordSchema,
});

export async function addUser(input: z.input<typeof userSchema>) {
  const parsed = userSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const user = await requireUser();
  return runAction(async () => {
    await createUser(user, parsed.data);
    revalidatePath("/admin");
    return {};
  });
}

// Kata sandi kosong berarti tidak diganti.
const editUserSchema = userSchema.omit({ role: true }).extend({ id: idSchema, password: newPasswordSchema.or(z.literal("")) });

export async function editUser(input: z.input<typeof editUserSchema>) {
  const parsed = editUserSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const user = await requireUser();
  return runAction(async () => {
    await updateUser(user, parsed.data);
    revalidatePath("/admin");
    return {};
  });
}

const thesisSchema = z.object({
  judul: z.string().trim().min(10, "Judul minimal 10 karakter.").max(300),
  mahasiswaId: z.string().min(1, "Pilih mahasiswa.").max(64),
  dosenId: z.string().min(1, "Pilih dosen pembimbing.").max(64),
});

export async function addThesis(input: z.input<typeof thesisSchema>) {
  const parsed = thesisSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const user = await requireUser();
  return runAction(async () => {
    await createThesis(user, parsed.data);
    revalidatePath("/admin/skripsi");
    return {};
  });
}

const editThesisSchema = thesisSchema.omit({ mahasiswaId: true }).extend({ id: idSchema });

export async function editThesis(input: z.input<typeof editThesisSchema>) {
  const parsed = editThesisSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const user = await requireUser();
  return runAction(async () => {
    await updateThesis(user, parsed.data);
    revalidatePath("/admin/skripsi");
    return {};
  });
}
