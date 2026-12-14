import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/auth/guard";
import { babLabel, formatWaktu, REVISION_ACTION_LABEL } from "@/lib/labels";
import { Formatted } from "@/components/inline-text";
import { ObjekView } from "@/components/skripsi-objek";
import { commentPieces } from "@/lib/revision/highlight";
import { parseObjek } from "@/lib/skripsi/format";
import { getItemHistory } from "@/lib/services/revision";

export const metadata: Metadata = { title: "Riwayat item revisi" };

type Props = Pick<PageProps<"/skripsi/[thesisId]/revisi/[itemId]">, "params">;

export default function ItemHistoryPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Memuat riwayat...</p>}>
      <ItemHistory params={params} />
    </Suspense>
  );
}

async function ItemHistory({ params }: Props) {
  const { thesisId, itemId } = await params;
  const user = await requireUser();
  const item = await getItemHistory(user, thesisId, itemId);
  if (!item) notFound();
  const { paragraph } = item;
  const objek = parseObjek(paragraph.teks);

  return (
    <>
      <Link
        href={`/skripsi/${thesisId}`}
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke detail skripsi
      </Link>

      <header className="mt-4 border-b pb-6">
        <h1 className="font-draft text-3xl font-semibold tracking-[-0.02em]">Riwayat item revisi</h1>
        <p className="mt-1 text-muted-foreground">
          {babLabel(paragraph.bab)}, komentar dari versi {item.versiDibuat}
        </p>
        <StatusBadge status={item.status} className="mt-3" />
        <p className="mt-3 font-medium">{item.komentar}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Kutipan: <q>{item.kutipan}</q>
        </p>
      </header>

      <section aria-labelledby="paragraf-heading" className="mt-8">
        <h2 id="paragraf-heading" className="font-draft text-xl font-semibold">
          {item.orphan ? `Paragraf terakhir sebelum dihapus (versi ${paragraph.version.nomor})` : "Paragraf sekarang"}
        </h2>
        {objek ? (
          <div className="mt-3 max-w-[70ch] font-draft text-lg">
            <ObjekView objek={objek} label={null} thesisId={thesisId} />
          </div>
        ) : (
          <p className="mt-3 max-w-[70ch] font-draft text-lg leading-relaxed">
            {commentPieces(paragraph.teks, [item]).map((piece, i) =>
              piece.ids.length > 0 ? (
                <mark key={i} className="rounded-sm bg-selected text-foreground underline decoration-brand decoration-2 underline-offset-4">
                  <Formatted text={piece.text} marks={piece.marks} />
                </mark>
              ) : (
                <Formatted key={i} text={piece.text} marks={piece.marks} />
              ),
            )}
          </p>
        )}
      </section>

      <section aria-labelledby="riwayat-heading" className="mt-10">
        <h2 id="riwayat-heading" className="font-draft text-xl font-semibold">
          Riwayat
        </h2>
        <ol className="mt-4 grid gap-6 border-l-2 pl-6">
          {item.events.map((event) => (
            <li key={event.id}>
              <p className="font-medium">{REVISION_ACTION_LABEL[event.aksi]}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {event.aktor.nama},{" "}
                <Link
                  href={`/skripsi/${thesisId}/versi/${event.version.nomor}`}
                  className="rounded-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  versi {event.version.nomor}
                </Link>
                , <time dateTime={event.createdAt.toISOString()}>{formatWaktu(event.createdAt)}</time>
              </p>
              {event.catatan && <p className="mt-2">{event.catatan}</p>}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
