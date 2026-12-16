import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/auth/roles";

// Pemeriksaan cepat sebelum halaman dirender, cukup dari token sesi tanpa query
// database. Pemeriksaan utama tetap di halaman dan service lewat requireRole.
export default auth((req) => {
  const role = req.auth?.user.role;
  if (!role) return NextResponse.redirect(new URL("/masuk", req.url));

  const { pathname } = req.nextUrl;
  const home = ROLE_HOME[role];
  const inOtherRoleArea = Object.values(ROLE_HOME).some(
    (area) => area !== home && (pathname === area || pathname.startsWith(`${area}/`)),
  );

  if (pathname === "/beranda" || inOtherRoleArea) {
    return NextResponse.redirect(new URL(home, req.url));
  }
});

export const config = {
  matcher: [
    "/beranda",
    "/mahasiswa/:path*",
    "/dosen/:path*",
    "/admin/:path*",
    "/skripsi/:path*",
    "/bank-pertanyaan",
    "/akun",
  ],
};
