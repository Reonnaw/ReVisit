import type { ReactNode } from "react";

/** Kepala halaman publik selain beranda, di atas permukaan sampul. */
export function PublicHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="sampul">
      <div className="wadah max-w-4xl pt-14 pb-14 sm:pt-20 sm:pb-16">
        <h1 className="font-draft text-5xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-6xl">{title}</h1>
        <div className="mt-6 max-w-2xl text-lg text-muted-foreground">{children}</div>
      </div>
    </header>
  );
}
