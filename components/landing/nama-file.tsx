const FILES = [
  "skripsi.docx",
  "skripsi_revisi.docx",
  "skripsi_revisi2_fix.docx",
  "skripsi_FINAL.docx",
  "skripsi_FINAL_beneran.docx",
  "bab3_dari_dosen(1).docx",
  "skripsi_FINAL_fix_banget.docx",
  "skripsi_semoga_acc.docx",
];

function Deret() {
  return FILES.map((nama) => (
    <span key={nama} className="px-6 font-skripsi text-xl whitespace-nowrap text-muted-foreground line-through decoration-ink-red decoration-2">
      {nama}
    </span>
  ));
}

/** Nama file yang dikenal semua mahasiswa akhir, dicoret tinta merah. */
export function NamaFile() {
  return (
    <div className="border-b bg-card">
      <p className="sr-only">Tidak perlu lagi menyimpan banyak salinan file seperti skripsi_FINAL_fix_banget.docx.</p>
      <div aria-hidden className="overflow-hidden py-5">
        <div className="berjalan flex w-max">
          <Deret />
          <Deret />
        </div>
      </div>
    </div>
  );
}
