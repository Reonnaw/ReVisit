import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/guard";
import { getEditorData } from "@/lib/services/thesis";
import { DraftEditor } from "./draft-editor";

export const metadata: Metadata = { title: "Editor draf" };

type Props = Pick<PageProps<"/skripsi/[thesisId]/editor">, "params">;

// Di luar layout dasbor: editor memakai seluruh layar seperti pengolah kata.
export default function EditorPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-6 text-muted-foreground">Memuat draf terakhir...</p>}>
      <EditorLoader params={params} />
    </Suspense>
  );
}

async function EditorLoader({ params }: Props) {
  const { thesisId } = await params;
  const user = await requireUser();
  const data = await getEditorData(user, thesisId);
  if (!data) notFound();
  const { thesis } = data;

  return (
    <DraftEditor
      thesisId={thesis.id}
      cover={{ judul: thesis.judul, nama: thesis.mahasiswa.nama, nim: thesis.mahasiswa.nimNidn }}
      baseNomor={data.baseNomor}
      paragraphs={data.paragraphs}
    />
  );
}
