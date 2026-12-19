import { KomaHalaman } from "@/components/koma/koma-halaman";
import { KomaPindah } from "@/components/koma/koma-intip";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  // overflow-x-clip: stempel hero muncul dengan zoom 150% dan sempat melebihi layar HP.
  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <SiteHeader />
      <div className="relative flex-1">
        <KomaPindah teks="Cilukba! Ketemu lagi." className="lg:[--k:6rem]" />
        <main className="pb-16">{children}</main>
      </div>
      {/* Duduk tepat di garis atas footer. */}
      <KomaHalaman className="wadah" />
      <SiteFooter />
    </div>
  );
}
