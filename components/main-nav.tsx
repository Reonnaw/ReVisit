"use client";

import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/generated/prisma/enums";

const NAV_ITEMS: Record<Role, { label: string; href: string }[]> = {
  MAHASISWA: [
    { label: "Dashboard", href: "/mahasiswa" },
    { label: "Latihan sempro", href: "/mahasiswa/latihan" },
    { label: "Jadwal bimbingan", href: "/mahasiswa/jadwal" },
  ],
  DOSEN: [
    { label: "Dashboard", href: "/dosen" },
    { label: "Jadwal bimbingan", href: "/dosen/jadwal" },
    { label: "Bank pertanyaan", href: "/bank-pertanyaan" },
  ],
  ADMIN: [
    { label: "Pengguna", href: "/admin" },
    { label: "Skripsi", href: "/admin/skripsi" },
    { label: "Bank pertanyaan", href: "/bank-pertanyaan" },
  ],
};

export function MainNav({ role }: { role: Role }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu utama" className="mx-auto w-full max-w-6xl overflow-x-auto px-4 pt-1 sm:px-6">
      <ul className="flex gap-1.5">
        {NAV_ITEMS[role].map(({ label, href }) => (
          <li key={label} className="shrink-0">
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={cn(
                // Seperti pembatas bab: yang aktif menyambung ke kertas di bawahnya.
                "block rounded-t-md bg-muted px-4 py-2.5 text-sm font-medium text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset",
                pathname === href && "kertas bg-background font-semibold text-foreground shadow-[inset_0_3px_0_var(--foil)] hover:bg-background",
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
