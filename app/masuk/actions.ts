"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { loginSchema } from "@/lib/auth/schema";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemoMode } from "@/lib/demo";

export type LoginState = { error?: string; email?: string };

/** Masuk cepat dengan akun contoh; ditolak jika mode demo tidak dinyalakan di server. */
export async function loginDemo(formData: FormData): Promise<LoginState> {
  const akun = Object.entries(DEMO_ACCOUNTS).find(([key]) => key === formData.get("akun"))?.[1];
  if (!isDemoMode() || !akun) return { error: "Akun contoh tidak tersedia." };
  const kiriman = new FormData();
  kiriman.set("email", akun.email);
  kiriman.set("password", DEMO_PASSWORD);
  const { error } = await login(kiriman);
  return { error: error && "Akun contoh belum ada di database ini." };
}

export async function login(formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) {
    return { error: "Isi email yang valid dan kata sandi.", email };
  }

  try {
    await signIn("credentials", { ...parsed.data, redirect: false });
    return { email };
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    return {
      error:
        error.type === "CredentialsSignin"
          ? "Email atau kata sandi salah."
          : "Server sedang bermasalah. Coba lagi beberapa saat lagi.",
      email,
    };
  }
}
