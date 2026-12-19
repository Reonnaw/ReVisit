import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { SessionActions } from "@/components/session-actions";
import { SessionStatusBadge } from "@/components/status-badge";
import { requireRole } from "@/lib/auth/guard";
import { formatTanggalSaja } from "@/lib/labels";
import { listSessionsForMahasiswa, todayInJakarta } from "@/lib/services/session";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Jadwal bimbingan" };

export default function StudentSchedulePage() {
  return (
    <>
      <PageHead title="Jadwal bimbingan">Ajukan waktu yang kamu bisa. Ringkasan dari dosen terkumpul di kartu bimbingan.</PageHead>
      <Suspense fallback={<p className="text-muted-foreground">Memuat jadwal...</p>}>
        <StudentSchedule />
      </Suspense>
    </>
  );
}

async function StudentSchedule() {
  const user = await requireRole("MAHASISWA");
  const thesis = await listSessionsForMahasiswa(user);
  if (!thesis) {
    return (
      <p className="text-muted-foreground">
        Skripsimu belum terdaftar. Minta admin prodi mendaftarkan judul dan dosen pembimbingmu.
      </p>
    );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-labelledby="riwayat-heading">
        <h2 id="riwayat-heading" className="mb-3 font-draft text-2xl font-semibold">
          Bimbingan dengan {thesis.dosen.nama}
        </h2>
        {thesis.sessions.length === 0 ? (
          <p className="text-muted-foreground">Belum ada jadwal. Ajukan tanggal dan jam yang kamu bisa.</p>
        ) : (
          <ul className="ruled divide-y">
            {thesis.sessions.map((session) => (
              <li key={session.id} className="grid gap-2 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold">
                    {formatTanggalSaja(session.tanggal)}, {session.slotMulai} sampai {session.slotSelesai}
                  </p>
                  <SessionStatusBadge status={session.status} />
                </div>
                {session.ringkasan && (
                  <p>
                    <span className="font-semibold">Ringkasan pembimbing:</span> {session.ringkasan}
                  </p>
                )}
                {(session.status === "DIAJUKAN" || session.status === "DISETUJUI") && (
                  <SessionActions sessionId={session.id} actions={["batalkan"]} />
                )}
              </li>
            ))}
          </ul>
        )}
        {thesis.sessions.some(({ status }) => status === "SELESAI") && (
          <Link
            href={`/skripsi/${thesis.id}/kartu-bimbingan`}
            className="mt-4 inline-block font-medium text-primary hover:underline"
          >
            Cetak kartu bimbingan
          </Link>
        )}
      </section>
      <RequestForm today={todayInJakarta()} />
    </div>
  );
}
