import { BookOpen, House, UserRound } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { TombolKoma } from "@/components/koma/koma-halaman";
import { KomaPindah } from "@/components/koma/koma-intip";
import { LogoutButton } from "@/components/logout-button";
import { MainNav } from "@/components/main-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { requireUser } from "@/lib/auth/guard";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/auth/roles";
import { buttonVariants } from "@/components/ui/button";

// Jalan kembali ke halaman publik: beranda dan panduan bagian peran pengguna.
const PUBLIC_LINKS = [
  { label: "Beranda", href: () => "/", Icon: House },
  { label: "Panduan", href: (role: string) => `/panduan#${role.toLowerCase()}`, Icon: BookOpen },
];

// Sesi dibaca saat request, jadi harus di dalam Suspense (aturan cacheComponents).
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-6 text-muted-foreground">Memuat akunmu...</p>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: ReactNode }) {
  const user = await requireUser();

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70 print:hidden">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 pt-3 sm:px-6">
          <Brand href={ROLE_HOME[user.role]} />
          <div className="flex min-w-0 items-center gap-1 sm:gap-3">
            <nav aria-label="Halaman publik" className="flex items-center">
              {PUBLIC_LINKS.map(({ label, href, Icon }) => (
                <Link
                  key={label}
                  href={href(user.role)}
                  title={label}
                  className={buttonVariants({ variant: "ghost", className: "px-3 text-muted-foreground" })}
                >
                  <Icon aria-hidden />
                  <span className="sr-only md:not-sr-only">{label}</span>
                </Link>
              ))}
              <ThemeToggle />
            </nav>
            <span aria-hidden className="hidden h-6 border-l sm:block" />
            <Link
              href="/akun"
              title="Akun dan kata sandi"
              className="group flex h-10 min-w-0 items-center rounded-sm px-3 text-sm leading-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-auto sm:px-0 sm:text-right"
            >
              <UserRound aria-hidden className="size-4 shrink-0 text-muted-foreground sm:hidden" />
              <span className="sr-only min-w-0 sm:not-sr-only">
                <span className="block truncate font-draft text-base font-semibold group-hover:underline">{user.name}</span>
                <span className="block text-muted-foreground">{ROLE_LABEL[user.role]}</span>
              </span>
            </Link>
            <LogoutButton />
          </div>
        </div>
        <MainNav role={user.role} />
      </header>
      <div className="relative flex-1">
        <KomaPindah />
        <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 print:p-0">
          {children}
          <TombolKoma />
        </main>
      </div>
    </>
  );
}
