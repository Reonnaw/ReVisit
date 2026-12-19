import type { CSSProperties, ReactNode } from "react";

/** Warna pembatas tiap peran, sama di beranda dan panduan. Teksnya gelap supaya kontrasnya lolos AA. */
const WARNA = { mahasiswa: "var(--tab-1)", dosen: "var(--tab-2)", admin: "var(--tab-3)" } as const;

/** Lembar dengan pembatas berwarna di atasnya, seperti map berkas. */
export function RoleTab({ peran, label, children }: { peran: keyof typeof WARNA; label: ReactNode; children: ReactNode }) {
  return (
    <div style={{ "--warna": WARNA[peran] } as CSSProperties}>
      <div className="w-fit rounded-t-lg bg-(--warna) px-6 pt-3 pb-2 text-[#1c1409] dark:text-[#fff8ea]">{label}</div>
      <div className="sheet border-t-4 border-t-(--warna) p-6 sm:p-9">{children}</div>
    </div>
  );
}
