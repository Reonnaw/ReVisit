import type { ReactNode } from "react";
import { Reveal } from "./reveal";

/** Judul bagian; `id` dipakai `aria-labelledby` pada <section>. */
export function SectionHeading({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <Reveal className="max-w-2xl">
      <p className="text-sm font-semibold tracking-wide text-primary uppercase">{eyebrow}</p>
      <h2 id={id} className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl">{title}</h2>
      {children && <p className="mt-4 text-muted-foreground sm:text-lg">{children}</p>}
    </Reveal>
  );
}
