import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guard";
import { babLabel, groupByBab } from "@/lib/labels";
import { listQuestions } from "@/lib/services/question";
import { DeleteQuestionButton, QuestionForm } from "./question-forms";

export const metadata: Metadata = { title: "Bank pertanyaan" };

export default function QuestionBankPage() {
  return (
    <>
      <h1 className="font-draft text-3xl font-semibold tracking-[-0.02em]">Bank pertanyaan</h1>
      <p className="mt-2 mb-6 max-w-prose text-muted-foreground">
        Pertanyaan per bab yang sering muncul saat sempro. Setelah ACC sempro, setiap pertanyaan menjadi kartu latihan
        mahasiswa untuk bab yang ada di skripsinya, dipasangkan dengan paragraf yang paling berkaitan.
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Memuat pertanyaan...</p>}>
        <QuestionBank />
      </Suspense>
    </>
  );
}

async function QuestionBank() {
  const user = await requireRole("DOSEN", "ADMIN");
  const questions = await listQuestions();

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {questions.length === 0 ? (
        <p className="text-muted-foreground">Bank masih kosong. Tambahkan pertanyaan pertama di samping.</p>
      ) : (
        <div className="grid gap-8">
          {groupByBab(questions).map(({ bab, items }) => (
            <section key={bab}>
              <h2 className="mb-3 font-draft text-lg font-semibold">{babLabel(bab)}</h2>
              <ul className="divide-y rounded-xl border bg-card shadow-sm">
                {items.map(({ id, pertanyaan, dibuatOleh }) => (
                  <li key={id} className="flex items-start justify-between gap-4 p-4">
                    <div>
                      <p>{pertanyaan}</p>
                      <p className="mt-1 text-sm text-muted-foreground">Ditambahkan oleh {dibuatOleh.nama}</p>
                    </div>
                    {(user.role === "ADMIN" || dibuatOleh.id === user.id) && <DeleteQuestionButton id={id} />}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <QuestionForm />
    </div>
  );
}
