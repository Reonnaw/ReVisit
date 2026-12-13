import { Fragment } from "react";
import type { DiffPart } from "@/lib/matching/diff";

const MARK = {
  added: { Tag: "ins", label: "ditambah", className: "bg-diff-added text-diff-added-foreground no-underline" },
  removed: { Tag: "del", label: "dihapus", className: "bg-diff-removed text-diff-removed-foreground" },
} as const;

/** Teks dengan kata yang ditambah dan dihapus ditandai, seperti contoh di halaman depan. */
export function DiffText({ parts }: { parts: DiffPart[] }) {
  return parts.map((part, i) => {
    if (part.type === "same") return <Fragment key={i}>{part.text}</Fragment>;
    const { Tag, label, className } = MARK[part.type];
    const text = part.text.trimEnd();
    return (
      <Fragment key={i}>
        <Tag className={`rounded-sm px-0.5 ${className}`}>
          <span className="sr-only">[{label}: </span>
          {text}
          <span className="sr-only">]</span>
        </Tag>
        {part.text.slice(text.length)}
      </Fragment>
    );
  });
}
