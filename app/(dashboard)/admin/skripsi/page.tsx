import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { requireRole } from "@/lib/auth/guard";
import { THESIS_STATUS_LABEL } from "@/lib/labels";
import { listAllTheses } from "@/lib/services/thesis";
import { listThesisCandidates } from "@/lib/services/user";
import { ThesisForm } from "./thesis-form";

export const metadata: Metadata = { title: "Skripsi" };

type Props = Pick<PageProps<"/admin/skripsi">, "searchParams">;

export default function AdminThesisPage({ searchParams }: Props) {
  return (
    <>
      <PageHead title="Skripsi">Satu mahasiswa satu judul, masing-masing dengan dosen pembimbingnya.</PageHead>
      <Suspense fallback={<p className="text-muted-foreground">Memuat daftar skripsi...</p>}>
        <ThesisAdmin searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ThesisAdmin({ searchParams }: Props) {
  await requireRole("ADMIN");
  const [theses, candidates, { ubah }] = await Promise.all([listAllTheses(), listThesisCandidates(), searchParams]);
  const editing = theses.find(({ id }) => id === ubah);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {theses.length === 0 ? (
        <p className="text-muted-foreground">Belum ada skripsi terdaftar.</p>
      ) : (
        <ul className="ruled divide-y">
          {theses.map(({ id, judul, status, mahasiswa, dosen }) => (
            <li key={id} className="grid gap-1 p-5">
              <Link href={`/skripsi/${id}`} className="font-semibold text-balance text-primary hover:underline">
                {judul}
              </Link>
              <p className="text-sm">
                {mahasiswa.nama} ({mahasiswa.nimNidn}), dibimbing {dosen.nama}
              </p>
              <p className="text-sm text-muted-foreground">{THESIS_STATUS_LABEL[status]}</p>
              <Link
                href={`/admin/skripsi?ubah=${id}#form-skripsi`}
                className="justify-self-start text-sm font-medium text-primary hover:underline"
              >
                Ubah judul atau pembimbing<span className="sr-only"> {mahasiswa.nama}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ThesisForm key={editing?.id ?? "baru"} thesis={editing} mahasiswa={candidates.mahasiswa} dosen={candidates.dosen} />
    </div>
  );
}
