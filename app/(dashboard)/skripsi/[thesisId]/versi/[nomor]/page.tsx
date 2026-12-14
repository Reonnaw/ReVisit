import { ArrowLeft, Download, GitCompareArrows, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cn } from "cn";
import { requireUser } from "@/lib/auth/guard";
import { formatWaktu, VERSION_SOURCE_LABEL } from "@/lib/labels";
import { getVersionForViewer } from "@/lib/services/thesis";
import { toSheets } from "@/lib/skripsi/format";
import { DraftArticle } from "./draft-article";

export const metadata: Metadata = { title: "Penampil draf" };

type Props = Pick<PageProps<"/skripsi/[thesisId]/versi/[nomor]">, "params">;

export default function ViewerPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Memuat draf...</p>}>
      <Viewer params={params} />
    </Suspense>
  );
}

const linkClass =
  "inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

async function Viewer({ params }: Props) {
  const { thesisId, nomor } = await params;
  const user = await requireUser();
  const nomorVersi = Number(nomor);
  const data = Number.isInteger(nomorVersi)
    ? await getVersionForViewer(user, thesisId, nomorVersi)
    : null;
  if (!data) notFound();
  const { thesis, version, orphanItems } = data;
  const isLatest = version.nomor === thesis.versions.at(-1)?.nomor;
  const canComment = isLatest && user.role === "DOSEN" && user.id === thesis.dosenId;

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
        <h1 className="font-draft text-3xl font-semibold tracking-[-0.02em]">Versi {version.nomor}</h1>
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
        <div className="mt-4 flex flex-wrap gap-2">
          {version.nomor > 1 && (
            <Link href={`/skripsi/${thesis.id}/versi/${version.nomor}/perubahan`} className={linkClass}>
              <GitCompareArrows aria-hidden className="size-4" />
              Perubahan dari versi {version.nomor - 1}
            </Link>
          )}
          {isLatest && user.id === thesis.mahasiswaId && (
            <Link href={`/skripsi/${thesis.id}/editor`} className={linkClass}>
              <PenLine aria-hidden className="size-4" />
              Lanjutkan di editor
            </Link>
          )}
          <a href={`/api/skripsi/${thesis.id}/versi/${version.nomor}/unduh`} className={linkClass}>
            <Download aria-hidden className="size-4" />
            {version.sumber === "EDITOR" ? "Unduh Word (format skripsi)" : "Unduh file asli"}
          </a>
        </div>
        {!isLatest && user.id === thesis.dosenId && (
          <p className="mt-4 text-sm text-muted-foreground">
            Ini bukan versi terbaru. Komentar hanya bisa diberikan pada versi terbaru.
          </p>
        )}
      </header>

      {canComment && (
        <p className="mt-6 text-sm text-muted-foreground">
          Blok teks pada satu paragraf untuk menulis komentar revisi. Setiap komentar diberi nomor dan warna status
          yang sama di naskah dan di panel samping.
        </p>
      )}
      <DraftArticle
        thesisId={thesis.id}
        sheets={toSheets(version.paragraphs)}
        orphanItems={orphanItems}
        canComment={canComment}
        canClaimItems={user.id === thesis.mahasiswaId}
      />
    </>
  );
}
