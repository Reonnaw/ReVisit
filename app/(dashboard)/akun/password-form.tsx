"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePassword } from "./actions";

const FIELDS = [
  { name: "lama", label: "Kata sandi lama", autoComplete: "current-password" },
  { name: "baru", label: "Kata sandi baru", autoComplete: "new-password" },
  { name: "ulangi", label: "Ulangi kata sandi baru", autoComplete: "new-password" },
] as const;

type FormState = { error?: string; done?: boolean };

export function PasswordForm() {
  async function submit(_state: FormState, formData: FormData): Promise<FormState> {
    const get = (name: string) => String(formData.get(name) ?? "");
    const result = await updatePassword({ lama: get("lama"), baru: get("baru"), ulangi: get("ulangi") });
    return result.ok ? { done: true } : { error: result.error };
  }
  const [state, action, pending] = useActionState(submit, {});

  return (
    <form action={action} className="grid gap-4 sheet p-5">
      <h2 className="font-draft text-2xl font-semibold">Ganti kata sandi</h2>
      {FIELDS.map(({ name, label, autoComplete }) => (
        <div key={name} className="grid gap-2">
          <Label htmlFor={name}>{label}</Label>
          <Input
            id={name}
            name={name}
            type="password"
            autoComplete={autoComplete}
            required
            minLength={name === "lama" ? undefined : 8}
            maxLength={200}
          />
          {name === "baru" && <p className="text-sm text-muted-foreground">Minimal 8 karakter.</p>}
        </div>
      ))}
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="text-sm font-medium">
          Kata sandi diganti. Pakai yang baru saat masuk berikutnya.
        </p>
      )}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Menyimpan..." : "Ganti kata sandi"}
      </Button>
    </form>
  );
}
