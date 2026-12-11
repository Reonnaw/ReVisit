import "server-only";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Role } from "@/lib/generated/prisma/enums";
import { verifyCredentials } from "@/lib/services/user";
import { loginSchema } from "./schema";

declare module "next-auth" {
  interface User {
    role: Role;
  }
  interface Session {
    user: { id: string; role: Role } & DefaultSession["user"];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/masuk" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        // Divalidasi lagi karena /api/auth bisa dipanggil tanpa lewat form masuk.
        const parsed = loginSchema.safeParse(credentials);
        return parsed.success ? verifyCredentials(parsed.data) : null;
      },
    }),
  ],
  callbacks: {
    // `user` hanya terisi saat login; setelah itu role dibaca dari token.
    jwt({ token, user }) {
      if (user) token.role = user.role;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub as string;
      session.user.role = token.role as Role;
      return session;
    },
  },
});
