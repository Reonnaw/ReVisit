import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/page-head";
import { requireRole } from "@/lib/auth/guard";
import type { CardSource } from "@/lib/generated/prisma/enums";
import { CARD_SOURCE_LABEL } from "@/lib/labels";
import { BOXES } from "@/lib/practice/leitner";
import { getPracticeOverview } from "@/lib/services/practice";
import { AiQuestionForm } from "./ai-form";
import { PracticeSession } from "./practice-session";
import { PracticeProgress } from "./progress";

export const metadata: Metadata = { title: "Latihan sempro" };

const BOX_HINT: Record<number, string> = {
  1: "diulang setiap latihan",
  2: "diulang setelah 1 hari",
  3: "diulang setelah 3 hari",
};

export default function PracticePage() {
  return (
    <>
      <PageHead title="Latihan sempro">Pertanyaan penguji dari skripsimu sendiri. Yang belum lancar muncul lebih sering.</PageHead>
      <Suspense fallback={<p className="text-muted-foreground">Memuat kartu latihan...</p>}>
        <Practice />
      </Suspense>
    </>
  );
}

async function Practice() {
  const user = await requireRole("MAHASISWA");
  const overview = await getPracticeOverview(user);

  if (!overview) {
    return (
      <p className="text-muted-foreground">
        Skripsimu belum terdaftar. Minta admin prodi mendaftarkan judul dan dosen pembimbingmu.
      </p>
    );
  }
  if (overview.thesis.status === "BIMBINGAN") {
    return (
      <div className="relative max-w-prose sheet klip px-6 pt-8 pb-6">
        <h2 className="font-draft text-2xl font-semibold">Latihan terbuka setelah ACC sempro</h2>
        <p className="mt-2 text-muted-foreground">
          Begitu pembimbing memberi ACC, komentar revisi, bank pertanyaan prodi, dan kalimat penting dari skripsimu menjadi
          kartu tanya jawab. Kartu yang sudah kamu kuasai muncul lebih jarang.
        </p>
      </div>
    );
  }

  const total = BOXES.reduce((sum, box) => sum + (overview.boxes[box] ?? 0), 0);
  const sources = Object.entries(overview.sources) as [CardSource, number][];

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div>
        <p className="mb-4 max-w-prose text-muted-foreground">
          {overview.due > 0
            ? `${overview.due} kartu siap diulang sekarang.`
            : total > 0
              ? "Semua kartu sedang menunggu jadwal ulangnya."
              : "Kartu disiapkan dari komentar revisi, bank pertanyaan, dan isi skripsimu saat latihan dimulai."}
        </p>
        <PracticeSession due={overview.due} />
        <PracticeProgress {...overview.progress} />
      </div>

      <aside className="grid gap-8">
        <section aria-labelledby="kotak-heading">
          <h2 id="kotak-heading" className="font-draft text-2xl font-semibold">
            Kotak kartu
          </h2>
          <dl className="mt-3 grid gap-2">
            {BOXES.map((box) => (
              <div key={box} className="flex items-baseline justify-between gap-4 border-b pb-2 text-sm">
                <dt>
                  <span className="font-medium">Kotak {box}</span>{" "}
                  <span className="text-muted-foreground">{BOX_HINT[box]}</span>
                </dt>
                <dd className="font-semibold tabular-nums">{overview.boxes[box] ?? 0}</dd>
              </div>
            ))}
          </dl>
          {sources.length > 0 && (
            <ul className="mt-3 grid gap-1 text-sm text-muted-foreground">
              {sources.map(([source, count]) => (
                <li key={source}>
                  {CARD_SOURCE_LABEL[source]}: <span className="tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {overview.aiEnabled && (
          <section aria-labelledby="ai-heading">
            <h2 id="ai-heading" className="font-draft text-2xl font-semibold">
              Pertanyaan dari isi bab
            </h2>
            <p className="mt-1 mb-3 text-sm text-muted-foreground">
              Groq membaca satu bab versi terbarumu dan menulis pertanyaan yang mungkin diajukan penguji, beserta petunjuk
              jawabannya. Periksa petunjuknya, karena bisa keliru.
            </p>
            <AiQuestionForm babs={overview.babs} />
          </section>
        )}
      </aside>
    </div>
  );
}
