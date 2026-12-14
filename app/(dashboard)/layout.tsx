import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/brand";
import { LogoutButton } from "@/components/logout-button";
import { MainNav } from "@/components/main-nav";
import { requireUser } from "@/lib/auth/guard";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/auth/roles";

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
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 pt-3 sm:px-6">
          <Brand href={ROLE_HOME[user.role]} />
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <div className="min-w-0 text-right text-sm leading-tight">
              <p className="truncate font-draft text-base font-semibold">{user.name}</p>
              <p className="text-muted-foreground">{ROLE_LABEL[user.role]}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
        <MainNav role={user.role} />
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        {children}
      </main>
    </>
  );
}
