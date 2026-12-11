import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrasi butuh koneksi langsung; pooler mode transaksi tidak mendukungnya.
    // Boleh kosong karena `prisma generate` saat install tidak menyentuh database.
    url: process.env.DIRECT_URL ?? "",
  },
});
