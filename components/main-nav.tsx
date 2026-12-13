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
    <nav aria-label="Menu utama" className="mx-auto w-full max-w-6xl overflow-x-auto px-2 sm:px-4">
      <ul className="flex">
        {NAV_ITEMS[role].map(({ label, href }) => (
          <li key={label} className="shrink-0">
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={cn(
                "block border-b-2 border-transparent px-3 py-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:bg-accent",
                pathname === href && "border-primary text-primary hover:text-primary",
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
