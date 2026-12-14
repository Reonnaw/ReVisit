import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

const links = [
  { href: "/#cara-kerja", label: "Cara kerja" },
  { href: "/#fitur", label: "Fitur" },
  { href: "/tentang", label: "Tentang" },
  { href: "/panduan", label: "Panduan" },
];

/** Header halaman publik (beranda, tentang, panduan). */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <Brand />
        <nav aria-label="Utama" className="order-last -mx-2 flex w-full overflow-x-auto sm:order-none sm:mx-0 sm:w-auto">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="rounded-md px-2 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Suspense fallback={<AccountButton label="Masuk" />}>
            <AccountLink />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

function AccountButton({ label }: { label: string }) {
  return (
    <Button asChild>
      {/* /beranda mengarahkan ke dashboard peran, atau ke halaman masuk bila belum login. */}
      <Link href="/beranda" prefetch={false}>
        {label}
      </Link>
    </Button>
  );
}

/** Pengguna yang sudah masuk dan membuka beranda atau panduan diberi jalan kembali ke dashboard. */
async function AccountLink() {
  await io();
  const session = await auth();
  return <AccountButton label={session ? "Ke dashboard" : "Masuk"} />;
}
