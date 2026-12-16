import { describe, expect, it } from "vitest";
import { kalimatHalaman, sapaanKoma } from "./sapaan";

const base = { status: "BIMBINGAN" as const, latestNomor: 2, counts: {} };

describe("sapaanKoma", () => {
  it("menemani selama masih ada catatan, termasuk setelah ACC", () => {
    const sapaan = sapaanKoma({ ...base, status: "ACC_SEMPRO", counts: { TERBUKA: 2, DITOLAK: 1, DITERIMA: 4 } });
    expect(sapaan.suasana).toBe("menemani");
    expect(sapaan.teks).toContain("3 catatan");
  });

  it("senang saat semua catatan diterima atau skripsi sudah ACC", () => {
    expect(sapaanKoma({ ...base, counts: { DITERIMA: 2 } }).suasana).toBe("senang");
    expect(sapaanKoma({ ...base, status: "ACC_SIDANG" }).suasana).toBe("senang");
  });

  it("tenang saat menunggu dosen, belum ada catatan, atau belum ada draf", () => {
    expect(sapaanKoma({ ...base, counts: { DIKLAIM: 1, DITERIMA: 2 } }).suasana).toBe("tenang");
    expect(sapaanKoma(base).suasana).toBe("tenang");
    expect(sapaanKoma({ ...base, latestNomor: null }).suasana).toBe("tenang");
  });
});

describe("kalimatHalaman", () => {
  it("membedakan halaman yang alamatnya saling mengawali", () => {
    const alamat = ["/skripsi/a", "/skripsi/a/versi/2", "/skripsi/a/versi/2/perubahan", "/skripsi/a/kartu-bimbingan", "/skripsi/a/revisi/b"];
    expect(new Set(alamat.map(kalimatHalaman)).size).toBe(alamat.length);
  });

  it("kosong di dashboard mahasiswa dan punya kalimat cadangan untuk halaman lain", () => {
    expect(kalimatHalaman("/mahasiswa")).toBeNull();
    expect(kalimatHalaman("/halaman-baru")).toBeTruthy();
  });
});
