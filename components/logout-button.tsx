"use client";

import { LogOut } from "lucide-react";
import { logout } from "@/app/(dashboard)/actions";
import { Button } from "@/components/ui/button";

async function logoutAndReload() {
  await logout();
  // Muat ulang penuh: Next.js menyimpan halaman terakhir di memori browser,
  // dan halaman akun ini tidak boleh tersisa untuk akun berikutnya.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}

export function LogoutButton() {
  return (
    <form action={logoutAndReload}>
      <Button type="submit" variant="ghost" className="px-3">
        <LogOut aria-hidden />
        <span className="sr-only sm:not-sr-only">Keluar</span>
      </Button>
    </form>
  );
}
