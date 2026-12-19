import type { ReactNode } from "react";
import { Reveal } from "./reveal";

/** Judul bagian; `id` dipakai `aria-labelledby` pada <section>. */
export function SectionHeading({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <Reveal className="max-w-3xl">
      <h2 id={id} className="font-draft text-4xl leading-[1.08] font-semibold tracking-[-0.025em] text-balance sm:text-[3.4rem]">
        {title}
      </h2>
      {children && <p className="mt-5 max-w-2xl text-muted-foreground sm:text-lg">{children}</p>}
    </Reveal>
  );
}
