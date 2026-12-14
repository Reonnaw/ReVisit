import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/guard";
import { formatTanggal, THESIS_STATUS_LABEL } from "@/lib/labels";
import { listThesesByMahasiswa } from "@/lib/services/thesis";

export const metadata: Metadata = { title: "Dashboard mahasiswa" };

export default function MahasiswaPage() {
  return (
    <>
      <h1 className="mb-6 font-draft text-3xl font-semibold tracking-[-0.02em]">Skripsiku</h1>
      <Suspense fallback={<p className="text-muted-foreground">Memuat skripsimu...</p>}>
        <ThesisList />
      </Suspense>
    </>
  );
}

async function ThesisList() {
  const user = await requireRole("MAHASISWA");
  const theses = await listThesesByMahasiswa(user.id);

  return (
    <>
      {theses.length === 0 && (
        <p className="text-muted-foreground">
          Skripsimu belum terdaftar. Minta admin prodi mendaftarkan judul dan dosen pembimbingmu.
        </p>
      )}
      {theses.map(({ id, judul, status, dosen, versions: [latest] }) => (
        <Card key={id}>
          <CardHeader>
            <h2 className="font-draft text-xl font-semibold text-balance">
              <Link href={`/skripsi/${id}`} className="hover:text-primary hover:underline">
                {judul}
              </Link>
            </h2>
          </CardHeader>
          <CardContent>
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
                  {latest
                    ? `Versi ${latest.nomor}, ${formatTanggal(latest.uploadedAt)}`
                    : "Belum ada draf"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      ))}
    </>
  );
}
