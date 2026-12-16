import { cn } from "cn";

export type Ekspresi = "biasa" | "senang" | "tidur";

/** Kepala Koma: telinganya tanda sisipkan (^) merah dari logo. Mata digeser lewat --mata-x dan --mata-y. */
function Kepala({ ekspresi }: { ekspresi: Ekspresi }) {
  return (
    <g>
      <path d="M27 40C27 22 41 17 56 17s29 5 29 23c0 15-12 24-29 24S27 55 27 40Z" className="fill-card" />
      {/* Bayangan tipis di pipi kanan dan rona pipi, supaya kepalanya tidak datar. */}
      <path d="M85 40c0 15-12 24-29 24-6 0-11-1-16-4 22 2 37-9 38-32 5 4 7 8 7 12Z" className="fill-foreground/10" stroke="none" />
      <ellipse cx="38" cy="49" rx="5" ry="3" className="fill-ink-red/20" stroke="none" />
      <ellipse cx="74" cy="49" rx="5" ry="3" className="fill-ink-red/20" stroke="none" />
      <path d="M29 31 33 7l15 11M64 18 79 7l4 24" className="fill-card stroke-ink-red" strokeWidth={4} />
      {ekspresi === "biasa" ? (
        <g className="koma-mata fill-foreground" stroke="none">
          <ellipse cx="45" cy="40" rx="3.4" ry="4.4" />
          <ellipse cx="67" cy="40" rx="3.4" ry="4.4" />
        </g>
      ) : (
        <path
          d={ekspresi === "senang" ? "M40 42q5-7 10 0M62 42q5-7 10 0" : "M40 40q5 5 10 0M62 40q5 5 10 0"}
          fill="none"
        />
      )}
      <path d="M54 47.5h4L56 50Z" className="fill-ink-red stroke-ink-red" strokeWidth={1.5} />
      <path d="M56 50.5c0 4-6 4.5-7 1M56 50.5c0 4 6 4.5 7 1" fill="none" strokeWidth={2} />
      <path d="M34 47l-13-2M34 52l-12 3M78 47l13-2M78 52l12 3" fill="none" strokeWidth={1.5} />
    </g>
  );
}

const svgProps = {
  "aria-hidden": true,
  strokeWidth: 2.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Koma duduk. Ekornya berbentuk tanda koma. */
export function KomaDuduk({ ekspresi, className }: { ekspresi: Ekspresi; className?: string }) {
  return (
    <svg {...svgProps} viewBox="0 0 124 112" className={cn("overflow-visible stroke-foreground", className)}>
      <path
        d="M103 58a10 10 0 0 1 10 10c0 21-13 36-33 41 11-9 18-18 19-31.5A10 10 0 0 1 103 58Z"
        className="koma-ekor fill-foreground"
      />
      <path d="M38 58c-10 12-14 30-11 44 1 5 3 7 8 7h42c5 0 7-2 8-7 3-14-1-32-11-44Z" className="fill-card" />
      <path d="M74 58c10 12 14 30 11 44-1 5-3 7-8 7H62c12-10 18-28 12-51Z" className="fill-foreground/10" stroke="none" />
      <path d="M47 109V94M65 109V94" fill="none" />
      <Kepala ekspresi={ekspresi} />
    </svg>
  );
}

/** Kepala Koma dengan dua kaki yang mencengkeram tepi; badannya terpotong di balik tepi itu. */
export function KomaMengintip({ ekspresi, className }: { ekspresi: Ekspresi; className?: string }) {
  return (
    <svg {...svgProps} viewBox="16 2 80 66" className={cn("overflow-visible stroke-foreground", className)}>
      <path d="M36 58h40v50H36Z" className="fill-card" />
      <Kepala ekspresi={ekspresi} />
      <path d="M26 78V65c0-8 14-8 14 0v13M72 78V65c0-8 14-8 14 0v13" className="fill-card" />
    </svg>
  );
}

/** Koma rebahan di atas kata yang harus ditebak. */
export function KomaRebahan({ ekspresi, className }: { ekspresi: Ekspresi; className?: string }) {
  return (
    <svg {...svgProps} viewBox="18 4 146 72" className={cn("overflow-visible stroke-foreground", className)}>
      <path d="M150 44a9 9 0 0 1 9 9c0 13-10 21-26 22 9-5 14-9 15-14a9 9 0 0 1 2-17Z" className="koma-ekor fill-foreground" />
      <path d="M50 75C48 42 78 34 104 36c26 2 38 18 36 39Z" className="fill-card" />
      <g transform="translate(0 10)">
        <Kepala ekspresi={ekspresi} />
      </g>
      <path d="M40 75c0-6 12-6 12 0M60 75c0-6 12-6 12 0" className="fill-card" />
    </svg>
  );
}
