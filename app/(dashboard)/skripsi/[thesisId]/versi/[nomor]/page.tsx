import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cn } from "cn";
import { requireUser } from "@/lib/auth/guard";
import { PLACEHOLDER } from "@/lib/docx/placeholder";
import { babLabel, formatWaktu, VERSION_SOURCE_LABEL } from "@/lib/labels";
import { getVersionForViewer } from "@/lib/services/thesis";

export const metadata: Metadata = { title: "Penampil draf" };

type Props = Pick<PageProps<"/skripsi/[thesisId]/versi/[nomor]">, "params">;

export default function ViewerPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Memuat draf...</p>}>
      <Viewer params={params} />
    </Suspense>
  );
}

const placeholders = new Set<string>(Object.values(PLACEHOLDER));

function groupByBab<T extends { bab: number }>(paragraphs: T[]) {
  // Urutan dokumen dipertahankan; "di luar bab" bisa muncul di awal dan di akhir.
  const groups: { bab: number; items: T[] }[] = [];
  for (const paragraph of paragraphs) {
    const last = groups.at(-1);
    if (last?.bab === paragraph.bab) last.items.push(paragraph);
    else groups.push({ bab: paragraph.bab, items: [paragraph] });
  }
  return groups;
}

async function Viewer({ params }: Props) {
  const { thesisId, nomor } = await params;
  const user = await requireUser();
  const nomorVersi = Number(nomor);
  const data = Number.isInteger(nomorVersi)
    ? await getVersionForViewer(user, thesisId, nomorVersi)
    : null;
  if (!data) notFound();
  const { thesis, version } = data;

  return (
    <>
      <Link
        href={`/skripsi/${thesis.id}`}
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke detail skripsi
      </Link>

      <header className="mt-4 border-b pb-6">
        <h1 className="text-2xl font-bold tracking-tight">Versi {version.nomor}</h1>
        <p className="mt-1 text-muted-foreground">
          {VERSION_SOURCE_LABEL[version.sumber]}, {formatWaktu(version.uploadedAt)}
        </p>
        {version.catatanMahasiswa && (
          <p className="mt-3">
            <span className="font-semibold">Catatan mahasiswa:</span> {version.catatanMahasiswa}
          </p>
        )}
        {thesis.versions.length > 1 && (
          <nav aria-label="Pilih versi" className="mt-4 flex flex-wrap gap-2">
            {thesis.versions.map(({ nomor }) => (
              <Link
                key={nomor}
                href={`/skripsi/${thesis.id}/versi/${nomor}`}
                aria-current={nomor === version.nomor ? "page" : undefined}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  nomor === version.nomor && "border-selected-border bg-selected text-accent-foreground",
                )}
              >
                Versi {nomor}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <article className="mx-auto mt-8 max-w-[70ch] font-draft text-lg leading-relaxed">
        {groupByBab(version.paragraphs).map(({ bab, items }, index) => (
          <section key={`${bab}-${index}`} className="mb-10">
            <h2 className="mb-4 font-sans text-sm font-semibold text-muted-foreground">
              {babLabel(bab)}
            </h2>
            {items.map(({ id, teks }) =>
              placeholders.has(teks) ? (
                <p
                  key={id}
                  className="my-4 rounded-lg border border-dashed bg-muted px-4 py-3 font-sans text-sm text-muted-foreground"
                >
                  {teks.slice(1, -1)} tidak ditampilkan
                </p>
              ) : (
                <p key={id} className="mb-4">
                  {teks}
                </p>
              ),
            )}
          </section>
        ))}
      </article>
    </>
  );
}
