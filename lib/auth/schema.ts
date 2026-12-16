import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(200),
});

export const newPasswordSchema = z.string().min(8, "Kata sandi minimal 8 karakter.").max(200, "Kata sandi maksimal 200 karakter.");

export type LoginInput = z.infer<typeof loginSchema>;
