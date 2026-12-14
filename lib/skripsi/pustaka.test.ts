import { describe, expect, it } from "vitest";
import { formatApa, labelSitasi, parseReferensi, periksaSitasi, sitasiDalam, sitasiPustaka } from "./pustaka";

// Bentuk ekspor BibTeX Mendeley: judul dalam kurung ganda, aksen LaTeX, halaman dengan "--".
const BIB = String.raw`
@article{Pressman2019,
author = {Pressman, Roger S. and Maxim, Bruce R.},
doi = {10.1000/xyz123},
journal = {Jurnal Sistem Informasi},
number = {2},
pages = {101--115},
title = {{Rekayasa perangkat lunak untuk usaha kecil}},
volume = {12},
year = {2019}
}
@book{BPS2020,
author = {{Badan Pusat Statistik}},
publisher = {Badan Pusat Statistik},
title = {Statistik {UMKM} Indonesia},
year = {2020}
}
@book{Sugiyono2019,
author = {Sugiyono},
edition = {2nd},
publisher = {Alfabeta},
title = {Metode penelitian kuantitatif, kualitatif, dan R\&D},
year = {2019}
}
@mastersthesis{Muller2021,
author = {M{\"{u}}ller, Ana},
school = {Universitas Gadjah Mada},
title = {Analisis persediaan},
year = {2021}
}
`;

const RIS = `TY  - CHAP
AU  - Wijaya, Budi
AU  - Santoso, Rina
AU  - Hartono, Dedi
A2  - Lestari, Sri
PY  - 2021///
TI  - Manajemen stok ritel
T2  - Bunga rampai bisnis digital
SP  - 45
EP  - 60
PB  - Gramedia
ER  -
`;

describe("impor referensi", () => {
  it("membaca BibTeX dari Mendeley dan memformatnya gaya APA", () => {
    const refs = parseReferensi(BIB);
    expect(refs.map(formatApa)).toEqual([
      "Pressman, R. S., & Maxim, B. R. (2019). Rekayasa perangkat lunak untuk usaha kecil. <i>Jurnal Sistem Informasi, 12</i>(2), 101–115. https://doi.org/10.1000/xyz123",
      "Badan Pusat Statistik. (2020). <i>Statistik UMKM Indonesia</i>.",
      "Sugiyono. (2019). <i>Metode penelitian kuantitatif, kualitatif, dan R&D</i> (Ed. ke-2). Alfabeta.",
      "Müller, A. (2021). <i>Analisis persediaan</i> [Tesis, Universitas Gadjah Mada].",
    ]);
  });

  it("membaca RIS, termasuk bab buku dengan editor", () => {
    const [ref] = parseReferensi(RIS);
    expect(formatApa(ref)).toBe(
      "Wijaya, B., Santoso, R., & Hartono, D. (2021). Manajemen stok ritel. Dalam S. Lestari (Ed.), <i>Bunga rampai bisnis digital</i> (hlm. 45–60). Gramedia.",
    );
  });
});

describe("sitasi", () => {
  it("mengambil nama dan tahun dari entri pustaka, APA maupun gaya lama", () => {
    expect(sitasiPustaka("Pressman, R. S., & Maxim, B. R. (2019). Rekayasa.")).toEqual({ nama: ["Pressman", "Maxim"], tahun: "2019" });
    expect(sitasiPustaka("Sugiyono. 2019. Metode Penelitian. Bandung: Alfabeta.")).toEqual({ nama: ["Sugiyono"], tahun: "2019" });
    expect(sitasiPustaka("Kementerian Pendidikan dan Kebudayaan. (2020). Pedoman.")?.nama).toEqual([
      "Kementerian Pendidikan dan Kebudayaan",
    ]);
    const tiga = sitasiPustaka("Wijaya, B., Santoso, R., & Hartono, D. (2021). Manajemen.")!;
    expect(labelSitasi(tiga, "kurung")).toBe("(Wijaya dkk., 2021)");
    expect(labelSitasi({ nama: ["Pressman", "Maxim"], tahun: "2019" }, "naratif")).toBe("Pressman dan Maxim (2019)");
  });

  it("menemukan sitasi dalam kurung dan naratif, tetapi bukan sembarang tahun", () => {
    expect(
      sitasiDalam("Menurut Sugiyono (2019), stok dicatat (Pressman & Maxim, 2019; Wijaya dkk., 2021: 4). Diatur UU No. 20 (2003)."),
    ).toEqual([
      { nama: "Pressman", tahun: "2019" },
      { nama: "Wijaya", tahun: "2021" },
      { nama: "Sugiyono", tahun: "2019" },
    ]);
    expect(sitasiDalam("Pada tahun 2019 (sebelum pandemi) penjualan naik.")).toEqual([]);
  });

  it("melaporkan sitasi tanpa entri dan entri yang belum disitasi", () => {
    const { entri, tanpaEntri } = periksaSitasi(
      ["Persediaan penting (Sugiyono, 2019).", "Menurut Budi (2020) dan Sugiyono (2019)."],
      ["Sugiyono. (2019). <i>Metode</i>.", "Arikunto, S. (2010). Prosedur."],
    );
    expect(entri.map(({ jumlah }) => jumlah)).toEqual([2, 0]);
    expect(tanpaEntri).toEqual([{ label: "Budi, 2020", paragraf: 1 }]);
  });
});
