import { DiffText } from "@/components/diff-text";
import { babLabel, groupByBab } from "@/lib/labels";
import type { ChangeRow } from "@/lib/matching/changes";

const KIND_LABEL = { same: "Tidak berubah", modified: "Diubah", new: "Paragraf baru", deleted: "Dihapus" } as const;

/** Paragraf yang tidak berubah berurutan dilipat, supaya yang dibaca hanya bagian yang berubah. */
function foldUnchanged(rows: ChangeRow[]) {
  const runs: ({ kind: "folded"; teks: string[] } | ChangeRow)[] = [];
  for (const row of rows) {
    const last = runs.at(-1);
    if (row.kind !== "same") runs.push(row);
    else if (last?.kind === "folded") last.teks.push(row.teks);
    else runs.push({ kind: "folded", teks: [row.teks] });
  }
  return runs;
}

export function ChangeList({ rows }: { rows: ChangeRow[] }) {
  return (
    <div className="font-draft text-lg leading-relaxed">
      {groupByBab(rows).map(({ bab, items }, index) => (
        <section key={`${bab}-${index}`} className="mb-10">
          <h3 className="mb-4 font-sans text-sm font-semibold text-muted-foreground">{babLabel(bab)}</h3>
          {foldUnchanged(items).map((run, i) =>
            run.kind === "folded" ? (
              <details key={i} className="group mb-4 font-sans text-sm">
                <summary className="w-fit rounded-md py-1 text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                  {run.teks.length} paragraf tidak berubah
                </summary>
                <div className="mt-2 grid gap-4 font-draft text-lg text-muted-foreground">
                  {run.teks.map((teks, j) => (
                    <p key={j}>{teks}</p>
                  ))}
                </div>
              </details>
            ) : (
              <div key={i} className="mb-5">
                <p className="mb-1 font-sans text-xs font-semibold text-muted-foreground">{KIND_LABEL[run.kind]}</p>
                {run.kind === "modified" ? (
                  <p>
                    <DiffText parts={run.parts} />
                  </p>
                ) : (
                  <p>
                    <DiffText parts={[{ type: run.kind === "new" ? "added" : "removed", text: run.teks }]} />
                  </p>
                )}
              </div>
            ),
          )}
        </section>
      ))}
    </div>
  );
}
