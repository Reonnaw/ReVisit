import type { PracticeResult } from "@/lib/generated/prisma/enums";
import { babLabel } from "@/lib/labels";
import type { practiceProgress } from "@/lib/practice/progress";

const RESULTS: { hasil: PracticeResult; label: string; dot: string }[] = [
  { hasil: "BISA", label: "Bisa", dot: "bg-status-diterima" },
  { hasil: "RAGU", label: "Ragu", dot: "bg-status-terbuka" },
  { hasil: "BELUM", label: "Belum bisa", dot: "bg-status-ditolak" },
];

export function PracticeProgress({ babs, terlemah }: ReturnType<typeof practiceProgress>) {
  if (babs.length === 0) return null;

  return (
    <section aria-labelledby="perkembangan-heading" className="mt-10">
      <h2 id="perkembangan-heading" className="font-draft text-2xl font-semibold">
        Perkembangan per bab
      </h2>
      <p className="mt-1 text-muted-foreground">
        {terlemah
          ? `${babLabel(terlemah.bab)} paling perlu diulang: ${terlemah.total - terlemah.BISA} dari ${terlemah.total} jawaban belum lancar.`
          : "Belum ada bab yang menonjol lemah. Teruskan latihannya."}
      </p>
      <ul aria-hidden className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {RESULTS.map(({ hasil, label, dot }) => (
          <li key={hasil} className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${dot}`} />
            {label}
          </li>
        ))}
      </ul>
      <ul className="mt-3 ruled divide-y px-4">
        {babs.map((entry) => (
          <li key={entry.bab} className="grid gap-2 py-3 sm:grid-cols-[5rem_1fr_11rem] sm:items-center sm:gap-5">
            <p className="font-medium">{babLabel(entry.bab)}</p>
            <div aria-hidden className="flex h-2.5 overflow-hidden bg-muted">
              {RESULTS.map(({ hasil, dot }) => (
                <span key={hasil} className={dot} style={{ width: `${(entry[hasil] / entry.total) * 100}%` }} />
              ))}
            </div>
            <p className="text-sm text-muted-foreground tabular-nums sm:text-right">
              <span className="sr-only">
                Bisa {entry.BISA}, ragu {entry.RAGU}, belum bisa {entry.BELUM}.{" "}
              </span>
              {entry.total} jawaban, rata-rata {entry.rataDetik} dtk
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
