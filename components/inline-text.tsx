import type { ReactNode } from "react";
import { type Mark, parseInline } from "@/lib/skripsi/inline";

const TAG: Record<Mark, "b" | "i" | "sup" | "sub"> = { b: "b", i: "i", sup: "sup", sub: "sub" };

/** Teks dengan format huruf tebal, miring, superskrip, atau subskrip. */
export function Formatted({ text, marks }: { text: string; marks: readonly Mark[] }) {
  return marks.reduceRight<ReactNode>((child, mark) => {
    const Tag = TAG[mark];
    return <Tag>{child}</Tag>;
  }, text);
}

/** Teks paragraf berformat seperti yang tersimpan (lib/skripsi/inline.ts). */
export function InlineText({ teks }: { teks: string }) {
  return parseInline(teks).map((run, i) => <Formatted key={i} text={run.text} marks={run.marks} />);
}
