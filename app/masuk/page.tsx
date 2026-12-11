import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { Card, CardContent } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <Brand />
      <h1 className="mt-6 text-2xl font-bold tracking-tight">Masuk ke akunmu</h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Akun dibuat oleh admin prodi. Hubungi admin jika belum punya.
      </p>
      <Card>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  );
}
