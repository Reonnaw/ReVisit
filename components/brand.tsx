import Link from "next/link";

export function Brand({ href = "/" }: { href?: "/" | "/beranda" }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="rounded-md text-xl font-bold tracking-tight text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      ReVisit
    </Link>
  );
}
