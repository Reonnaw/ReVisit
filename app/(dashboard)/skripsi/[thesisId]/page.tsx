import { Download, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/guard";
import { formatWaktu, THESIS_STATUS_LABEL, VERSION_SOURCE_LABEL } from "@/lib/labels";
import { getThesisDetail } from "@/lib/services/thesis";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Detail skripsi" };

export default function ThesisPage({ params }: PageProps<"/skripsi/[thesisId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Memuat skripsi...</p>}>
      <ThesisDetail params={params} />
    </Suspense>
  );
}

async function ThesisDetail({ params }: Pick<PageProps<"/skripsi/[thesisId]">, "params">) {
  const { thesisId } = await params;
  const user = await requireUser();
  const thesis = await getThesisDetail(user, thesisId);
  if (!thesis) notFound();

  const isOwner = user.id === thesis.mahasiswaId;

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-balance">{thesis.judul}</h1>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-muted-foreground">Mahasiswa</dt>
          <dd className="font-medium">
            {thesis.mahasiswa.nama} ({thesis.mahasiswa.nimNidn})
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Dosen pembimbing</dt>
          <dd className="font-medium">{thesis.dosen.nama}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Status</dt>
          <dd className="font-medium">{THESIS_STATUS_LABEL[thesis.status]}</dd>
        </div>
      </dl>

      {isOwner && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold">Kirim draf baru</h2>
          <p className="mt-1 mb-4 text-muted-foreground">
            Setiap impor menjadi versi baru. Tabel, gambar, dan rumus tampil sebagai penanda.
          </p>
          <ImportForm thesisId={thesis.id} />
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold">Riwayat versi</h2>
        {thesis.versions.length === 0 ? (
          <p className="text-muted-foreground">
            {isOwner
              ? "Belum ada draf. Impor file .docx pertamamu di atas."
              : "Mahasiswa belum mengirim draf."}
          </p>
        ) : (
          <ol className="divide-y rounded-xl border bg-card shadow-sm">
            {thesis.versions.map((version) => (
              <li
                key={version.nomor}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold">
                    Versi {version.nomor}{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      {VERSION_SOURCE_LABEL[version.sumber]}, {version._count.paragraphs} paragraf
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground">{formatWaktu(version.uploadedAt)}</p>
                  {version.catatanMahasiswa && (
                    <p className="mt-2 text-sm">{version.catatanMahasiswa}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    href={`/skripsi/${thesis.id}/versi/${version.nomor}`}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <FileText aria-hidden className="size-4" />
                    Lihat
                  </Link>
                  {version.fileKey && (
                    <a
                      href={`/api/skripsi/${thesis.id}/versi/${version.nomor}/unduh`}
                      className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <Download aria-hidden className="size-4" />
                      Unduh .docx
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
