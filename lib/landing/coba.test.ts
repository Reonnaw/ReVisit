import { describe, expect, it } from "vitest";
import { cobaRevisi } from "./coba";

const LAMA = "Data dikumpulkan melalui wawancara terhadap beberapa pemilik usaha kecil.";

describe("cobaRevisi", () => {
  it("membedakan teks yang sama, diperbaiki, ditulis ulang, dan dihapus", () => {
    expect(cobaRevisi(LAMA, `${LAMA} `).jenis).toBe("sama");
    expect(cobaRevisi(LAMA, LAMA.replace("beberapa", "12")).jenis).toBe("dikenali");
    expect(cobaRevisi(LAMA, "Sampel dipilih secara acak dari siswa kelas sepuluh.").jenis).toBe("baru");
    expect(cobaRevisi(LAMA, "  ").jenis).toBe("dihapus");
  });

  it("menghitung perubahan tanda baca sebagai perbaikan walau kata-katanya sama", () => {
    expect(cobaRevisi(LAMA, LAMA.replace("kecil.", "kecil!"))).toMatchObject({ jenis: "dikenali", persen: 100 });
  });
});
