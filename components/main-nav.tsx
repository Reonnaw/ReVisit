"use client";

import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/generated/prisma/enums";

// Menu tanpa `href` belum dibuat dan tampil dengan label "Segera".
const NAV_ITEMS: Record<Role, { label: string; href?: "/mahasiswa" | "/dosen" | "/admin" }[]> = {
  MAHASISWA: [
    { label: "Dashboard", href: "/mahasiswa" },
    { label: "Latihan sempro" },
    { label: "Jadwal bimbingan" },
  ],
  DOSEN: [
    { label: "Dashboard", href: "/dosen" },
    { label: "Bank pertanyaan" },
    { label: "Jadwal bimbingan" },
  ],
  ADMIN: [{ label: "Pengguna", href: "/admin" }, { label: "Bank pertanyaan" }],
};

export function MainNav({ role }: { role: Role }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Menu utama" className="mx-auto w-full max-w-6xl overflow-x-auto px-2 sm:px-4">
      <ul className="flex">
        {NAV_ITEMS[role].map(({ label, href }) => (
          <li key={label} className="shrink-0">
            {href ? (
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
            ) : (
              <span className="block px-3 py-3 text-sm text-muted-foreground">
                {label} <span className="text-xs">(Segera)</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
