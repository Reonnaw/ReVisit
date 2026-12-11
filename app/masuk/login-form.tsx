"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, type LoginState } from "./actions";

async function submitLogin(_state: LoginState, formData: FormData) {
  const result = await login(formData);
  // Muat ulang penuh: redirect ke /masuk dari sebelum login masih tersimpan
  // di memori browser dan akan terulang jika pindah halaman tanpa reload.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (!result.error) window.location.assign("/beranda");
  return result;
}

export function LoginForm() {
  const [state, action, pending] = useActionState(submitLogin, {});

  return (
    <form action={action} className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Kata sandi</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Memeriksa akun..." : "Masuk"}
      </Button>
    </form>
  );
}
