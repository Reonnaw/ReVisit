import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { SessionActions } from "@/components/session-actions";
import { SessionStatusBadge } from "@/components/status-badge";
import { requireRole } from "@/lib/auth/guard";
import { formatTanggalSaja } from "@/lib/labels";
import { dateKey, listSessionsForDosen, type SessionAction, todayInJakarta } from "@/lib/services/session";

export const metadata: Metadata = { title: "Jadwal bimbingan" };

export default function LecturerSchedulePage() {
  return (
    <>
      <PageHead title="Jadwal bimbingan">Setujui pengajuan mahasiswa, lalu tutup pertemuan dengan ringkasan.</PageHead>
      <Suspense fallback={<p className="text-muted-foreground">Memuat jadwal...</p>}>
        <LecturerSchedule />
      </Suspense>
    </>
  );
}

type Session = Awaited<ReturnType<typeof listSessionsForDosen>>[number];

function actionsFor(session: Session, today: string): SessionAction[] {
  const day = dateKey(session.tanggal);
  if (session.status === "DIAJUKAN") return day < today ? ["tolak"] : ["setujui", "tolak"];
  if (session.status === "DISETUJUI") return day <= today ? ["selesai", "batalkan"] : ["batalkan"];
  return [];
}

async function LecturerSchedule() {
  const user = await requireRole("DOSEN");
  const sessions = await listSessionsForDosen(user);
  const today = todayInJakarta();

  const groups = [
    {
      title: "Menunggu persetujuan",
      empty: "Tidak ada pengajuan baru.",
      items: sessions.filter(({ status }) => status === "DIAJUKAN"),
    },
    {
      title: "Disetujui",
      empty: "Tidak ada bimbingan yang dijadwalkan.",
      items: sessions.filter(({ status }) => status === "DISETUJUI"),
    },
    {
      title: "Riwayat",
      empty: "Belum ada bimbingan yang selesai atau dibatalkan.",
      items: sessions.filter(({ status }) => status === "SELESAI" || status === "DIBATALKAN").reverse(),
    },
  ];

  return (
    <div className="grid gap-10">
      {groups.map(({ title, empty, items }) => (
        <section key={title} aria-label={title}>
          <h2 className="mb-3 font-draft text-2xl font-semibold">
            {title} <span className="font-normal text-muted-foreground tabular-nums">({items.length})</span>
          </h2>
          {items.length === 0 ? (
            <p className="text-muted-foreground">{empty}</p>
          ) : (
            <ul className="ruled divide-y">
              {items.map((session) => (
                <li key={session.id} className="grid gap-3 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-start md:gap-8">
                  <div className="grid gap-1">
                    <p className="font-semibold">
                      {formatTanggalSaja(session.tanggal)}, {session.slotMulai} sampai {session.slotSelesai}
                    </p>
                    <p>
                      {session.thesis.mahasiswa.nama},{" "}
                      <Link href={`/skripsi/${session.thesis.id}`} className="text-primary hover:underline">
                        {session.thesis.judul}
                      </Link>
                    </p>
                    <SessionStatusBadge status={session.status} />
                    {session.ringkasan && <p className="mt-1">{session.ringkasan}</p>}
                  </div>
                  <SessionActions sessionId={session.id} actions={actionsFor(session, today)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
