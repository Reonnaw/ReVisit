/** Akun contoh dari `pnpm db:seed`. Tombol masuk cepat hanya tampil jika DEMO_MODE=1. */
export const DEMO_PASSWORD = "revisit123";

export const DEMO_ACCOUNTS = {
  dosen: { email: "nailah@revisit.test", label: "Dosen pembimbing", hint: "Tinjau klaim dan tulis catatan" },
  mahasiswa: { email: "arif@revisit.test", label: "Mahasiswa, sedang revisi", hint: "Perbaiki catatan dan kirim versi baru" },
  sempro: { email: "salsa@revisit.test", label: "Mahasiswa, siap sempro", hint: "Coba kartu latihan tanya jawab" },
} as const;

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

export function isDemoMode() {
  return process.env.DEMO_MODE === "1";
}

/** Data akun contoh dikunci di situs demo, supaya satu pengunjung tidak mengunci pengunjung berikutnya. */
export function isLockedDemoAccount(email: string) {
  return isDemoMode() && email.endsWith("@revisit.test");
}
