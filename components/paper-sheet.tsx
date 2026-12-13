import { MessageSquare } from "lucide-react";
import type { ReactNode } from "react";
import { isSubheading } from "@/lib/editor/blocks";
import { babHeading } from "@/lib/labels";

/**
 * Selembar A4 untuk satu bab, karena setiap bab skripsi dimulai di halaman baru.
 * Margin 4-3-3-3 cm baru dipakai saat layar cukup lebar untuk selembar A4.
 */
export function PaperSheet({ bab, children }: { bab: number; children: ReactNode }) {
  return (
    <section className="mx-auto mb-8 w-full max-w-[21cm] border bg-card px-5 py-8 font-skripsi text-[12pt] leading-[1.725] shadow-sm sm:px-12 sm:py-12 lg:min-h-[29.7cm] lg:pt-[4cm] lg:pr-[3cm] lg:pb-[3cm] lg:pl-[4cm]">
      <h2 className="mb-[1.725em] text-center font-bold">{babHeading(bab)}</h2>
      {children}
    </section>
  );
}

/** Format paragraf naskah: subjudul tebal tanpa inden, isi rata kanan-kiri dengan inden baris pertama. */
export function paragraphClass(teks: string) {
  return isSubheading(teks) ? "mt-[0.86em] font-bold" : "text-justify indent-[1.27cm]";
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
