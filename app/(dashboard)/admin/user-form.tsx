"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABEL } from "@/lib/auth/roles";
import type { Role } from "@/lib/generated/prisma/enums";
import { addUser } from "./actions";

type Values = { nama: string; email: string; nimNidn: string; role: Role; password: string };
type FormState = { error?: string; done?: string; values?: Values };

export function UserForm() {
  const router = useRouter();

  async function submit(_state: FormState, formData: FormData): Promise<FormState> {
    const get = (name: string) => String(formData.get(name) ?? "");
    const values = {
      nama: get("nama"),
      email: get("email"),
      nimNidn: get("nimNidn"),
      role: get("role") as Role,
      password: get("password"),
    };
    const result = await addUser(values);
    // Isian dikembalikan saat gagal, karena React mengosongkan form setelah setiap kiriman.
    if (!result.ok) return { error: result.error, values };
    router.refresh();
    return { done: `Akun ${values.nama} dibuat. Berikan email dan kata sandi awalnya kepada pemilik akun.` };
  }
  const [state, action, pending] = useActionState(submit, {});

  return (
    <form action={action} className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="font-draft text-lg font-semibold">Tambah akun</h2>
      <div className="grid gap-2">
        <Label htmlFor="nama">Nama lengkap</Label>
        <Input id="nama" name="nama" required maxLength={100} defaultValue={state.values?.nama} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required defaultValue={state.values?.email} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="nimNidn">NIM atau NIDN</Label>
        <Input id="nimNidn" name="nimNidn" required maxLength={30} defaultValue={state.values?.nimNidn} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="role">Peran</Label>
        <select
          id="role"
          name="role"
          required
          defaultValue={state.values?.role ?? "MAHASISWA"}
          className="h-11 rounded-lg border border-input bg-card px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {(Object.keys(ROLE_LABEL) as Role[]).map((role) => (
            <option key={role} value={role}>
              {ROLE_LABEL[role]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Kata sandi awal</Label>
        <Input id="password" name="password" type="text" autoComplete="off" required minLength={8} maxLength={200} />
        <p className="text-sm text-muted-foreground">Minimal 8 karakter.</p>
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="text-sm font-medium">
          {state.done}
        </p>
      )}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Membuat akun..." : "Buat akun"}
      </Button>
    </form>
  );
}
