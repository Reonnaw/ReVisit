import Link from "next/link";
import { Brand } from "@/components/brand";

const links = [
  { href: "/tentang", label: "Tentang ReVisit" },
  { href: "/panduan", label: "Panduan penggunaan" },
  { href: "/masuk", label: "Masuk" },
];

/** Footer halaman publik. */
export function SiteFooter() {
  return (
    <footer className="sampul">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.5fr_1fr] sm:px-6">
        <div>
          <Brand />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            Web bimbingan skripsi yang menyorot bagian yang berubah, supaya
            dosen dan mahasiswa membahas revisi, bukan mencari-cari halaman.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col items-start gap-2 text-sm sm:items-end">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <p className="border-t py-5 text-xs text-muted-foreground">
          Karya tim puding ngawi barat, Universitas Negeri Surabaya, untuk IT Competition 2026 subtema Pendidikan dan Literasi.
        </p>
      </div>
    </footer>
  );
}
