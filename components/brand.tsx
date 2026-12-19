import { cn } from "cn";
import Link from "next/link";

/**
 * Tanda koreksi "sisipkan" dari proofreading: caret merah menunjuk celah di baris teks,
 * tempat perbaikan ditambahkan. Ubinnya mengikuti warna teks; sama dengan app/icon.svg.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 32 32"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      <rect width="32" height="32" rx="7" fill="currentColor" />
      <path d="M8 10.5h16M8 17h6m4 0h6" className="stroke-background" strokeWidth={3} />
      <path d="M12.5 25 16 19.5l3.5 5.5" stroke="var(--koreksi, #fca5a5)" strokeWidth={2.75} />
    </svg>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <LogoMark className="size-7 text-primary" />
      <span className="font-draft text-[1.4rem] leading-none font-semibold tracking-[-0.01em] text-foreground">
        ReVisit
      </span>
    </Link>
  );
}
