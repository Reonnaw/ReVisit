import Link from "next/link";
import { formatRelatif } from "@/lib/labels";
import { listActivity } from "@/lib/services/activity";
import type { SessionUser } from "@/lib/services/access";

/** Kabar terbaru dari pihak lain, ditulis seperti daftar catatan tempel di samping meja. */
export async function ActivityList({ user }: { user: SessionUser }) {
  const items = await listActivity(user);

  return (
    <section aria-labelledby="kabar-heading" className="relative sheet klip px-5 pt-7 pb-5">
      <h2 id="kabar-heading" className="font-draft text-xl font-semibold">
        Kabar terbaru
      </h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Belum ada kabar. Kegiatan baru muncul di sini.</p>
      ) : (
        <ol className="mt-3 divide-y divide-dashed">
          {items.map(({ id, at, siapa, teks, kutipan, href }) => (
            <li key={id} className="py-3 text-sm first:pt-1 last:pb-0">
              <Link href={href} className="group block rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="font-semibold">{siapa}</span> <span className="group-hover:underline">{teks}</span>
                {kutipan && <span className="mt-0.5 line-clamp-2 font-draft text-base leading-snug text-ink-red italic">{kutipan}</span>}
                <time dateTime={at.toISOString()} className="mt-0.5 block text-xs text-muted-foreground">
                  {formatRelatif(at)}
                </time>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
