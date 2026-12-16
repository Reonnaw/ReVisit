import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GuideLink } from "@/components/guide-link";
import { NewMark } from "@/components/visit-marker";
import { requireRole } from "@/lib/auth/guard";
import { formatTanggal, THESIS_STATUS_LABEL } from "@/lib/labels";
import { listThesesByDosen } from "@/lib/services/thesis";

export const metadata: Metadata = { title: "Dashboard dosen" };

export default function DosenPage() {
  return (
    <>
        <h1 className="mb-6 font-draft text-3xl font-semibold tracking-[-0.02em]">Mahasiswa bimbingan</h1>
        <Suspense fallback={<p className="text-muted-foreground">Memuat daftar mahasiswa...</p>}>
          <ThesisList />
        </Suspense>
        <GuideLink href="/panduan#dosen" />
    </>
  );
}

async function ThesisList() {
  const user = await requireRole("DOSEN");
  const theses = await listThesesByDosen(user.id);

  if (theses.length === 0) {
    return (
      <p className="text-muted-foreground">
        Belum ada mahasiswa bimbingan. Admin prodi yang menetapkan dosen pembimbing.
      </p>
    );
  }

  const klaim = theses.reduce((sum, { _count }) => sum + _count.revisionItems, 0);
  const jadwal = theses.reduce((sum, { _count }) => sum + _count.sessions, 0);
  const summary = [
    { label: "Mahasiswa bimbingan", value: theses.length },
    { label: "Klaim perbaikan menunggu", value: klaim },
    { label: "Jadwal perlu dijawab", value: jadwal },
  ];
  // Mahasiswa yang menunggu tanggapan tampil paling atas; sort stabil menjaga urutan nama.
  const sorted = theses.toSorted(
    (a, b) => b._count.revisionItems + b._count.sessions - (a._count.revisionItems + a._count.sessions),
  );

  return (
    <>
      <dl className="mb-8 ruled grid grid-cols-3 divide-x">
        {summary.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse gap-1 p-4 sm:p-5">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-draft text-3xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="ruled divide-y">
        {sorted.map(({ id, judul, status, mahasiswa, versions: [latest], _count }) => (
          <li key={id} className="grid gap-3 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8">
            <div>
              <h2 className="font-draft text-lg font-semibold">
                {mahasiswa.nama}{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  {mahasiswa.nimNidn}
                </span>{" "}
                {latest && (
                  <NewMark
                    userId={user.id}
                    thesisId={id}
                    at={Math.max(latest.uploadedAt.getTime(), latest.revisionEvents[0]?.createdAt.getTime() ?? 0)}
                    label="Baru"
                  />
                )}
              </h2>
              <Link href={`/skripsi/${id}`} className="mt-1 block text-primary hover:underline">
                {judul}
              </Link>
              {(_count.revisionItems > 0 || _count.sessions > 0) && (
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {_count.revisionItems > 0 && latest && (
                    <li>
                      <Link
                        href={`/skripsi/${id}/versi/${latest.nomor}/perubahan`}
                        className="inline-flex items-center gap-2 font-medium hover:underline"
                      >
                        <span aria-hidden className="size-2.5 rounded-full bg-status-diklaim" />
                        {_count.revisionItems} klaim perbaikan menunggu tinjauan
                      </Link>
                    </li>
                  )}
                  {_count.sessions > 0 && (
                    <li>
                      <Link href="/dosen/jadwal" className="inline-flex items-center gap-2 font-medium hover:underline">
                        <span aria-hidden className="size-2.5 rounded-full bg-status-terbuka" />
                        {_count.sessions} jadwal bimbingan diajukan
                      </Link>
                    </li>
                  )}
                </ul>
              )}
            </div>
            <div className="text-sm sm:text-right">
              <p className="font-medium">{THESIS_STATUS_LABEL[status]}</p>
              <p className="text-muted-foreground">
                {latest
                  ? `Versi ${latest.nomor}, ${formatTanggal(latest.uploadedAt)}`
                  : "Belum ada draf"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
