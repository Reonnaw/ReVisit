import { ArrowLeft, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChangeList } from "@/components/change-list";
import { DiffText } from "@/components/diff-text";
import { requireUser } from "@/lib/auth/guard";
import { babLabel, formatWaktu, VERSION_SOURCE_LABEL } from "@/lib/labels";
import { countChanges } from "@/lib/matching/changes";
import { diffWords } from "@/lib/matching/diff";
import { getVersionChanges } from "@/lib/services/thesis";
import { ReviewForm } from "./review-form";

export const metadata: Metadata = { title: "Perubahan versi" };

type Props = Pick<PageProps<"/skripsi/[thesisId]/versi/[nomor]/perubahan">, "params">;

export default function ChangesPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Membandingkan versi...</p>}>
      <Changes params={params} />
    </Suspense>
  );
}

async function Changes({ params }: Props) {
  const { thesisId, nomor } = await params;
  const user = await requireUser();
  const nomorVersi = Number(nomor);
  const data = Number.isInteger(nomorVersi) ? await getVersionChanges(user, thesisId, nomorVersi) : null;
  if (!data) notFound();
  const { thesis, version, rows, claimed, isLatest } = data;
  const isDosen = user.id === thesis.dosenId;
  const counts = rows ? countChanges(rows) : null;

  return (
    <>
      <Link
        href={`/skripsi/${thesis.id}/versi/${version.nomor}`}
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Baca versi {version.nomor} utuh
      </Link>

      <header className="mt-4 border-b pb-6">
        <h1 className="font-draft text-3xl font-semibold tracking-[-0.02em]">
          Perubahan versi {version.nomor}
          {rows && <span className="font-normal text-muted-foreground"> dari versi {version.nomor - 1}</span>}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {VERSION_SOURCE_LABEL[version.sumber]}, {formatWaktu(version.uploadedAt)}
        </p>
        {version.catatanMahasiswa && (
          <p className="mt-3">
            <span className="font-semibold">Catatan mahasiswa:</span> {version.catatanMahasiswa}
          </p>
        )}
      </header>

      {claimed.length > 0 && (
        <section aria-labelledby="klaim-heading" className="mt-8">
          <h2 id="klaim-heading" className="font-draft text-xl font-semibold">
            Klaim perbaikan yang menunggu tinjauan ({claimed.length})
          </h2>
          <p className="mt-1 text-muted-foreground">
            {isDosen
              ? "Bandingkan paragraf saat Anda berkomentar dengan paragraf sekarang, lalu terima atau kembalikan."
              : "Pembimbing akan menerima atau mengembalikan klaim ini."}
          </p>
          <ul className="mt-4 grid gap-4">
            {claimed.map((item) => (
              <li key={item.id} className="rounded-xl border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">
                    {babLabel(item.bab)}, komentar dari versi {item.baselineNomor}
                  </p>
                  <Link
                    href={`/skripsi/${thesis.id}/revisi/${item.id}`}
                    className="rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    Lihat riwayat
                  </Link>
                </div>
                <p className="mt-1 font-medium">{item.komentar}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Kutipan: <q>{item.kutipan}</q>
                </p>
                {item.catatanKlaim && (
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">Catatan mahasiswa:</span> {item.catatanKlaim}
                  </p>
                )}

                {item.unchanged && (
                  <p className="mt-3 flex gap-2 rounded-lg bg-warning-background px-3 py-2 text-sm font-medium text-foreground">
                    <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
                    Paragraf ini sama persis dengan saat komentar dibuat di versi {item.baselineNomor}. Klaim selesai tanpa perubahan teks.
                  </p>
                )}
                {item.orphan && (
                  <p className="mt-3 text-sm font-medium">Paragrafnya dihapus dari versi terbaru.</p>
                )}
                <p className="mt-3 font-draft text-lg leading-relaxed">
                  {item.baselineTeks && !item.unchanged && !item.orphan ? (
                    <DiffText parts={diffWords(item.baselineTeks, item.teks)} />
                  ) : (
                    item.teks
                  )}
                </p>
                {isDosen && <ReviewForm itemId={item.id} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="isi-heading" className="mt-10">
        <h2 id="isi-heading" className="font-draft text-xl font-semibold">
          Perubahan isi
        </h2>
        {!rows || !counts ? (
          <p className="mt-1 text-muted-foreground">Ini versi pertama, belum ada versi sebelumnya untuk dibandingkan.</p>
        ) : counts.modified + counts.new + counts.deleted === 0 ? (
          <p className="mt-1 text-muted-foreground">Isi versi ini sama dengan versi {version.nomor - 1}.</p>
        ) : (
          <>
            <p className="mt-1 text-muted-foreground">
              {counts.modified} paragraf diubah, {counts.new} baru, {counts.deleted} dihapus, {counts.same} tidak
              berubah.
            </p>
            <div className="mx-auto mt-8 max-w-[70ch]">
              <ChangeList rows={rows} />
            </div>
          </>
        )}
      </section>

      {!isLatest && (
        <p className="mt-6 text-sm text-muted-foreground">
          Ini bukan versi terbaru. Klaim perbaikan hanya ditinjau di halaman perubahan versi terbaru.
        </p>
      )}
    </>
  );
}
