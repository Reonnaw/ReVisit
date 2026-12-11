"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { loginSchema } from "@/lib/auth/schema";

export type LoginState = { error?: string; email?: string };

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
