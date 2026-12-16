import { Download, FileText, GitCompareArrows, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/guard";
import { formatWaktu, THESIS_STATUS_LABEL, VERSION_SOURCE_LABEL } from "@/lib/labels";
import { getThesisDetail } from "@/lib/services/thesis";
import { StatusBadge } from "@/components/status-badge";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { buttonVariants } from "@/components/ui/button";
import { ImportForm } from "./import-form";
import { StatusForm } from "./status-form";

const STATUS_ORDER: RevisionStatus[] = ["TERBUKA", "DIKLAIM", "DITOLAK", "DITERIMA"];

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
  const isDosen = user.id === thesis.dosenId;
  const [latestVersion] = thesis.versions;

  return (
    <>
      <h1 className="font-draft text-3xl font-semibold tracking-[-0.02em] text-balance">{thesis.judul}</h1>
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
      <Link
        href={`/skripsi/${thesis.id}/kartu-bimbingan`}
        className="mt-4 inline-block font-medium text-primary hover:underline"
      >
        Kartu bimbingan
      </Link>

      <section className="mt-10">
        <h2 className="font-draft text-xl font-semibold">Item revisi</h2>
        {Object.keys(thesis.itemCounts).length === 0 ? (
          <p className="mt-1 text-muted-foreground">
            Belum ada komentar dosen. Komentar muncul di bawah paragrafnya pada versi terbaru.
          </p>
        ) : (
          <>
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              {STATUS_ORDER.filter((status) => thesis.itemCounts[status]).map((status) => (
                <li key={status} className="flex items-center gap-2">
                  <StatusBadge status={status} />
                  <span className="font-semibold tabular-nums">{thesis.itemCounts[status]}</span>
                </li>
              ))}
            </ul>
            {latestVersion && (
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                <Link
                  href={`/skripsi/${thesis.id}/versi/${latestVersion.nomor}`}
                  className="font-medium text-primary hover:underline"
                >
                  Lihat komentar di versi terbaru
                </Link>
                {thesis.itemCounts.DIKLAIM > 0 && (
                  <Link
                    href={`/skripsi/${thesis.id}/versi/${latestVersion.nomor}/perubahan`}
                    className="font-medium text-primary hover:underline"
                  >
                    {isDosen ? "Tinjau klaim perbaikan" : "Lihat klaim yang menunggu tinjauan"}
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {isDosen && (
        <section className="mt-10">
          <h2 className="mb-1 font-draft text-xl font-semibold">ACC</h2>
          <p className="mb-4 text-muted-foreground">
            Setelah ACC sempro, komentar revisi dan isi skripsi menjadi kartu latihan tanya jawab mahasiswa.
          </p>
          <StatusForm thesisId={thesis.id} status={thesis.status} />
        </section>
      )}

      {isOwner && (
        <section className="mt-10">
          <h2 className="font-draft text-xl font-semibold">Kirim draf baru</h2>
          <p className="mt-1 mb-4 text-muted-foreground">
            Tulis langsung di browser mulai dari versi terakhir, atau impor file Word. Keduanya menjadi versi baru.
            Naskah dari editor diunduh sebagai file Word berformat skripsi: A4, margin 4-4-3-3 cm, Times New
            Roman 12, spasi 1,5, lengkap dengan halaman judul dan daftar isi.
          </p>
          <Link href={`/skripsi/${thesis.id}/editor`} className={buttonVariants({ className: "mb-6" })}>
            <PenLine aria-hidden />
            {latestVersion ? `Edit versi ${latestVersion.nomor} di editor` : "Mulai menulis di editor"}
          </Link>
          <ImportForm thesisId={thesis.id} />
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 font-draft text-xl font-semibold">Riwayat versi</h2>
        {thesis.versions.length === 0 ? (
          <p className="text-muted-foreground">
            {isOwner
              ? "Belum ada draf. Impor file .docx pertamamu di atas."
              : "Mahasiswa belum mengirim draf."}
          </p>
        ) : (
          <ol className="ruled divide-y">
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
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link
                    href={`/skripsi/${thesis.id}/versi/${version.nomor}`}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <FileText aria-hidden className="size-4" />
                    Lihat
                  </Link>
                  {version.nomor > 1 && (
                    <Link
                      href={`/skripsi/${thesis.id}/versi/${version.nomor}/perubahan`}
                      className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <GitCompareArrows aria-hidden className="size-4" />
                      Perubahan
                    </Link>
                  )}
                  <a
                    href={`/api/skripsi/${thesis.id}/versi/${version.nomor}/unduh`}
                    className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <Download aria-hidden className="size-4" />
                    {version.sumber === "EDITOR" ? "Unduh Word" : "Unduh file asli"}
                  </a>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
