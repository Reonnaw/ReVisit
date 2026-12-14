import { describe, expect, it } from "vitest";
import { nextStepForMahasiswa } from "./next-step";

const base = { thesisId: "t1", status: "BIMBINGAN" as const, latestNomor: 3, counts: {} };

describe("nextStepForMahasiswa", () => {
  it("asks for a first draft when there is no version", () => {
    expect(nextStepForMahasiswa({ ...base, latestNomor: null, counts: { TERBUKA: 2 } }).href).toBe("/skripsi/t1");
  });

  it("puts returned fixes before open comments and claims", () => {
    const step = nextStepForMahasiswa({ ...base, counts: { DITOLAK: 1, TERBUKA: 4, DIKLAIM: 2 } });
    expect(step.text).toMatch(/^1 perbaikan dikembalikan/);
    expect(step.href).toBe("/skripsi/t1/versi/3");
  });

  it("points to the change list while claims wait for review", () => {
    expect(nextStepForMahasiswa({ ...base, counts: { DIKLAIM: 2, DITERIMA: 5 } }).href).toBe("/skripsi/t1/versi/3/perubahan");
  });

  it("suggests practice after ACC and a session otherwise", () => {
    expect(nextStepForMahasiswa({ ...base, status: "ACC_SEMPRO", counts: { DITERIMA: 5 } }).href).toBe("/mahasiswa/latihan");
    expect(nextStepForMahasiswa(base).href).toBe("/mahasiswa/jadwal");
  });
});
