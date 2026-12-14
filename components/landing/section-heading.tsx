import type { ReactNode } from "react";
import { Reveal } from "./reveal";

/** Judul bagian; `id` dipakai `aria-labelledby` pada <section>. */
export function SectionHeading({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <Reveal className="max-w-2xl">
      <h2 id={id} className="font-draft text-3xl leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2.75rem]">
        {title}
      </h2>
      {children && <p className="mt-4 text-muted-foreground sm:text-lg">{children}</p>}
    </Reveal>
  );
}
