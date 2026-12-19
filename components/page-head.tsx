import { cn } from "cn";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Kepala halaman dashboard: judul besar dengan stabilo, keterangan, dan ruang untuk tindakan di kanan. */
export function PageHead({
  title,
  back,
  children,
  aside,
  polos = false,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
  aside?: ReactNode;
  /** Tanpa stabilo, untuk judul panjang seperti judul skripsi. */
  polos?: boolean;
}) {
  return (
    <header className="mb-8 border-b-2 border-foreground/80 pb-6">
      {back && <BackLink {...back} />}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-3xl">
          <h1
            className={cn(
              "font-draft leading-[1.12] font-semibold tracking-[-0.025em] text-balance",
              polos ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl",
            )}
          >
            {polos ? title : <span className="stabilo">{title}</span>}
          </h1>
          {children && <div className="mt-4 max-w-prose text-muted-foreground">{children}</div>}
        </div>
        {aside}
      </div>
    </header>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex items-center gap-2 rounded-md text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {label}
    </Link>
  );
}
