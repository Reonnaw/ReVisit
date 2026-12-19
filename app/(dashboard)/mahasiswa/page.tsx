import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivityList } from "@/components/activity-list";
import { GuideLink } from "@/components/guide-link";
import { KomaDashboard } from "@/components/koma/koma-dashboard";
import { KomaHalaman } from "@/components/koma/koma-halaman";
import { PageHead } from "@/components/page-head";
import { REVISION_DOT, SessionStatusBadge, StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { NewMark } from "@/components/visit-marker";
import { requireRole } from "@/lib/auth/guard";
import { nextStepForMahasiswa } from "@/lib/dashboard/next-step";
import type { RevisionStatus } from "@/lib/generated/prisma/enums";
import { sapaanKoma } from "@/lib/koma/sapaan";
import { formatTanggal, formatTanggalSaja, THESIS_STATUS_LABEL } from "@/lib/labels";
import { listThesesByMahasiswa } from "@/lib/services/thesis";

export const metadata: Metadata = { title: "Dashboard mahasiswa" };

// Urutan isi batang progres: yang sudah beres di kiri.
const PROGRESS_ORDER: RevisionStatus[] = ["DITERIMA", "DIKLAIM", "TERBUKA", "DITOLAK"];

export default function MahasiswaPage() {
  return (
    <>
      <PageHead title="Skripsiku" />
      <Suspense fallback={<p className="text-muted-foreground">Memuat skripsimu...</p>}>
        <ThesisList />
      </Suspense>
      <GuideLink href="/panduan#mahasiswa" />
    </>
  );
}

async function ThesisList() {
  const user = await requireRole("MAHASISWA");
  const theses = await listThesesByMahasiswa(user.id);
  const [utama] = theses;

  return (
    <>
      <div className="flex flex-col justify-between gap-x-8 sm:flex-row">
        <p className="mt-1 mb-6 text-muted-foreground">{user.name && `Halo, ${user.name.split(" ")[0]}. `}Ini keadaan bimbinganmu hari ini.</p>
        {/* Koma duduk tepat di tepi atas lembar skripsi. */}
        {utama && (
          <div className="flex min-h-9 items-end self-end sm:max-w-md sm:pr-6">
            <KomaDashboard
              bisaMain={utama.versions.length > 0}
              {...sapaanKoma({ status: utama.status, latestNomor: utama.versions[0]?.nomor ?? null, counts: utama.itemCounts })}
            />
          </div>
        )}
      </div>
      {theses.length === 0 && (
        <>
          <p className="text-muted-foreground">
            Skripsimu belum terdaftar. Minta admin prodi mendaftarkan judul dan dosen pembimbingmu.
          </p>
          <KomaHalaman teks="Aku tunggu kertasmu di sini." className="mt-12 border-b pr-2" />
        </>
      )}
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="grid gap-10">
      {theses.map(({ id, judul, status, dosen, versions: [latest], sessions: [nextSession], itemCounts }) => {
        const step = nextStepForMahasiswa({ thesisId: id, status, latestNomor: latest?.nomor ?? null, counts: itemCounts });
        const total = Object.values(itemCounts).reduce((sum, count) => sum + count, 0);
        const kabarDosen = latest?.revisionEvents[0]?.createdAt;
        return (
          <Card key={id}>
            <CardHeader>
              {kabarDosen && (
                <NewMark userId={user.id} thesisId={id} at={kabarDosen.getTime()} label="Ada tanggapan baru dari dosen" />
              )}
              <h2 className="font-draft text-2xl leading-tight font-semibold text-balance sm:text-3xl">
                <Link href={`/skripsi/${id}`} className="hover:text-primary hover:underline">
                  {judul}
                </Link>
              </h2>
            </CardHeader>
            <CardContent className="grid gap-8">
              <dl className="grid gap-4 text-base sm:grid-cols-3">
                <div>
                  <dt className="text-sm text-muted-foreground">Dosen pembimbing</dt>
                  <dd className="font-medium">{dosen.nama}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Status</dt>
                  <dd className="font-medium">{THESIS_STATUS_LABEL[status]}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Versi terakhir</dt>
                  <dd className="font-medium">
                    {latest ? `Versi ${latest.nomor}, ${formatTanggal(latest.uploadedAt)}` : "Belum ada draf"}
                  </dd>
                </div>
              </dl>

              {/* Seperti catatan pulpen merah di pinggir naskah. */}
              <section aria-labelledby={`langkah-${id}`} className="border-l-2 border-ink-red pl-4">
                <h3 id={`langkah-${id}`} className="font-draft text-lg font-semibold text-ink-red italic">
                  Langkah berikutnya
                </h3>
                <p className="mt-1">{step.text}</p>
                <Link href={step.href} className={buttonVariants({ className: "mt-3" })}>
                  {step.action}
                  <ArrowRight aria-hidden />
                </Link>
              </section>

              <div className="grid gap-8 sm:grid-cols-2">
                <section aria-labelledby={`progres-${id}`}>
                  <h3 id={`progres-${id}`} className="font-draft text-lg font-semibold">
                    Catatan revisi
                  </h3>
                  {total === 0 ? (
                    <p className="mt-1 text-muted-foreground">Belum ada catatan dari dosen.</p>
                  ) : (
                    <>
                      <p className="mt-1 text-muted-foreground">
                        <span className="font-semibold text-foreground tabular-nums">{itemCounts.DITERIMA ?? 0}</span> dari{" "}
                        <span className="tabular-nums">{total}</span> catatan sudah diterima dosen
                      </p>
                      <div aria-hidden className="mt-3 flex h-2.5 overflow-hidden bg-muted">
                        {PROGRESS_ORDER.map((key) =>
                          itemCounts[key] ? (
                            <span key={key} className={REVISION_DOT[key]} style={{ width: `${(itemCounts[key] / total) * 100}%` }} />
                          ) : null,
                        )}
                      </div>
                      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                        {PROGRESS_ORDER.filter((key) => itemCounts[key]).map((key) => (
                          <li key={key} className="flex items-center gap-1.5">
                            <StatusBadge status={key} />
                            <span className="text-sm font-semibold tabular-nums">{itemCounts[key]}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </section>

                <section aria-labelledby={`jadwal-${id}`}>
                  <h3 id={`jadwal-${id}`} className="font-draft text-lg font-semibold">
                    Bimbingan terdekat
                  </h3>
                  {nextSession ? (
                    <>
                      <p className="mt-1 font-medium">{formatTanggalSaja(nextSession.tanggal)}</p>
                      <p className="text-muted-foreground tabular-nums">
                        {nextSession.slotMulai}–{nextSession.slotSelesai}
                      </p>
                      <div className="mt-1">
                        <SessionStatusBadge status={nextSession.status} />
                      </div>
                    </>
                  ) : (
                    <p className="mt-1 text-muted-foreground">
                      Belum ada jadwal.{" "}
                      <Link href="/mahasiswa/jadwal" className="font-medium text-primary hover:underline">
                        Ajukan bimbingan
                      </Link>
                    </p>
                  )}
                </section>
              </div>
            </CardContent>
          </Card>
        );
      })}
      </div>
      {utama && <ActivityList user={user} />}
      </div>
    </>
  );
}
