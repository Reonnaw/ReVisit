"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, runAction } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/guard";
import { createThesis } from "@/lib/services/thesis";
import { createUser } from "@/lib/services/user";

const userSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 huruf.").max(100),
  email: z.string().trim().toLowerCase().pipe(z.email("Email tidak valid.")),
  nimNidn: z.string().trim().regex(/^[A-Za-z0-9]{3,30}$/, "NIM/NIDN hanya huruf dan angka, 3 sampai 30 karakter."),
  role: z.enum(["MAHASISWA", "DOSEN", "ADMIN"], "Pilih peran."),
  password: z.string().min(8, "Kata sandi awal minimal 8 karakter.").max(200),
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
