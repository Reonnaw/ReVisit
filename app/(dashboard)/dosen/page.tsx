import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivityList } from "@/components/activity-list";
import { GuideLink } from "@/components/guide-link";
import { PageHead } from "@/components/page-head";
import { NewMark } from "@/components/visit-marker";
import { requireRole } from "@/lib/auth/guard";
import { formatTanggal, THESIS_STATUS_LABEL } from "@/lib/labels";
import { listThesesByDosen } from "@/lib/services/thesis";

export const metadata: Metadata = { title: "Dashboard dosen" };

export default function DosenPage() {
  return (
    <>
        <PageHead title="Mahasiswa bimbingan">Yang menunggu tanggapan Anda ada di urutan teratas.</PageHead>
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
      <dl className="sampul mb-10 grid grid-cols-3 divide-x shadow-[0_18px_36px_-22px_rgb(15_59_56/0.9)]">
        {summary.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse gap-1 p-4 sm:p-6">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-draft text-3xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ul className="grid gap-4">
        {sorted.map(({ id, judul, status, mahasiswa, versions: [latest], _count }) => (
          <li
            key={id}
            className={cn(
              "relative grid gap-3 sheet p-5 pl-7 before:absolute before:inset-y-0 before:left-0 before:w-2 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8",
              // Punggung map: merah jika ada yang menunggu dosen, hijau jika sudah ACC.
              _count.revisionItems + _count.sessions > 0 ? "before:bg-ink-red" : status === "BIMBINGAN" ? "before:bg-border" : "before:bg-status-diterima",
            )}
          >
            <div>
              <h2 className="font-draft text-2xl font-semibold">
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
      <ActivityList user={user} />
      </div>
    </>
  );
}
