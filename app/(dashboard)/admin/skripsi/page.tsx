import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guard";
import { THESIS_STATUS_LABEL } from "@/lib/labels";
import { listAllTheses } from "@/lib/services/thesis";
import { listThesisCandidates } from "@/lib/services/user";
import { ThesisForm } from "./thesis-form";

export const metadata: Metadata = { title: "Skripsi" };

export default function AdminThesisPage() {
  return (
    <>
      <h1 className="mb-6 font-draft text-3xl font-semibold tracking-[-0.02em]">Skripsi</h1>
      <Suspense fallback={<p className="text-muted-foreground">Memuat daftar skripsi...</p>}>
        <ThesisAdmin />
      </Suspense>
    </>
  );
}

async function ThesisAdmin() {
  await requireRole("ADMIN");
  const [theses, candidates] = await Promise.all([listAllTheses(), listThesisCandidates()]);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {theses.length === 0 ? (
        <p className="text-muted-foreground">Belum ada skripsi terdaftar.</p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card shadow-sm">
          {theses.map(({ id, judul, status, mahasiswa, dosen }) => (
            <li key={id} className="grid gap-1 p-5">
              <Link href={`/skripsi/${id}`} className="font-semibold text-balance text-primary hover:underline">
                {judul}
              </Link>
              <p className="text-sm">
                {mahasiswa.nama} ({mahasiswa.nimNidn}), dibimbing {dosen.nama}
              </p>
              <p className="text-sm text-muted-foreground">{THESIS_STATUS_LABEL[status]}</p>
            </li>
          ))}
        </ul>
      )}
      <ThesisForm mahasiswa={candidates.mahasiswa} dosen={candidates.dosen} />
    </div>
  );
}
