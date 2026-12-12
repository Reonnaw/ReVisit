import { describe, expect, it } from "vitest";
import { canAccessThesis } from "./access";

const thesis = { mahasiswaId: "mhs-1", dosenId: "dsn-1" };

describe("canAccessThesis", () => {
  it.each([
    [{ id: "mhs-1", role: "MAHASISWA" }, true],
    [{ id: "mhs-2", role: "MAHASISWA" }, false],
    [{ id: "dsn-1", role: "DOSEN" }, true],
    [{ id: "dsn-2", role: "DOSEN" }, false],
    [{ id: "adm", role: "ADMIN" }, true],
    // id dosen pembimbing tidak memberi akses jika perannya mahasiswa
    [{ id: "dsn-1", role: "MAHASISWA" }, false],
  ] as const)("%o -> %s", (user, expected) => {
    expect(canAccessThesis(user, thesis)).toBe(expected);
  });
});
