import { MessageSquare } from "lucide-react";
import type { ReactNode } from "react";
import { babHeading } from "@/lib/labels";
import type { Kind } from "@/lib/skripsi/format";

/**
 * Selembar A4 untuk satu bab atau satu bagian (ABSTRAK, DAFTAR PUSTAKA), karena
 * masing-masing dimulai di halaman baru. Margin 4-4-3-3 cm baru dipakai saat layar
 * cukup lebar untuk selembar A4; ukurannya sama dengan file Word hasil unduhan.
 */
export function PaperSheet({ bab, title, children }: { bab: number; title?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto mb-8 w-full max-w-[21cm] border bg-card px-5 py-8 font-skripsi text-[12pt] leading-[1.725] shadow-sm sm:px-12 sm:py-12 lg:min-h-[29.7cm] lg:pt-[4cm] lg:pr-[3cm] lg:pb-[3cm] lg:pl-[4cm]">
      {(bab > 0 || title) && (
        <header className="mb-[4.5em] text-center font-bold">
          {bab > 0 && <h2>{babHeading(bab)}</h2>}
          {title}
        </header>
      )}
      {children}
    </section>
  );
}

// Sama dengan gaya paragraf di lib/docx/export.ts.
const KIND_CLASS: Record<Kind, string> = {
  paragraf: "text-justify indent-[1.27cm]",
  subjudul: "mt-[1em] font-bold",
  daftar: "text-justify pl-[1.27cm] -indent-[0.63cm]",
  pustaka: "mb-[1em] pl-[1.27cm] -indent-[1.27cm] leading-[1.15]",
  judulBab: "text-center font-bold",
  judulBagian: "text-center font-bold",
  sisipan: "text-center italic text-muted-foreground",
  sumber: "-mt-[0.5em] mb-[1em] text-[11pt] leading-[1.15]",
  tabel: "",
  gambar: "",
  persamaan: "",
};

export function paragraphClass(kind: Kind) {
  return KIND_CLASS[kind];
}

/** Jumlah komentar di margin kanan halaman; daftarnya ada di panel samping. */
export function MarginCommentCount({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span
      aria-hidden
      className="absolute top-0.5 -right-14 hidden items-center gap-1 rounded-full border bg-card px-2 py-0.5 font-sans text-xs font-medium xl:inline-flex"
    >
      <MessageSquare className="size-3.5 text-status-terbuka" />
      {count}
    </span>
  );
}
