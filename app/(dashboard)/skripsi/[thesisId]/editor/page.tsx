import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/guard";
import { getEditorData } from "@/lib/services/thesis";
import { DraftEditor } from "./draft-editor";

export const metadata: Metadata = { title: "Editor draf" };

type Props = Pick<PageProps<"/skripsi/[thesisId]/editor">, "params">;

export default function EditorPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Memuat draf terakhir...</p>}>
      <EditorLoader params={params} />
    </Suspense>
  );
}

async function EditorLoader({ params }: Props) {
  const { thesisId } = await params;
  const user = await requireUser();
  const data = await getEditorData(user, thesisId);
  if (!data) notFound();

  return (
    <>
      <Link
        href={`/skripsi/${data.thesis.id}`}
        className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke detail skripsi
      </Link>
      <h1 className="mt-4 font-draft text-3xl font-semibold tracking-[-0.02em] text-balance">{data.thesis.judul}</h1>
      <DraftEditor thesisId={data.thesis.id} baseNomor={data.baseNomor} paragraphs={data.paragraphs} />
    </>
  );
}
