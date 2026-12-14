import { BookOpen } from "lucide-react";
import Link from "next/link";

/** Tautan ke panduan peran ini, untuk pengguna yang baru pertama masuk. */
export function GuideLink({ href }: { href: string }) {
  return (
    <p className="mt-10 flex items-center gap-2 border-t pt-6 text-sm text-muted-foreground">
      <BookOpen aria-hidden className="size-4 shrink-0" />
      <span>
        Bingung harus mulai dari mana?{" "}
        <Link href={href} className="font-medium text-primary hover:underline">
          Baca panduan langkah demi langkah
        </Link>
      </span>
    </p>
  );
}
