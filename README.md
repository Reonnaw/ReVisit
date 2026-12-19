<img src="app/icon.svg" alt="Logo ReVisit" width="64" height="64">

# ReVisit

Web bimbingan skripsi yang berpusat pada perubahan. ReVisit memasangkan setiap
paragraf draf dengan versi sebelumnya, sehingga dosen pembimbing cukup meninjau
bagian yang berubah, dan catatan revisi ikut berpindah ke versi baru tanpa hilang.

Tema: *Empowering Innovation Through Technology*, subtema **Pendidikan dan Literasi**.

## Masalah dan solusi

| Masalah | Solusi di ReVisit |
| --- | --- |
| Dosen membaca ulang seluruh draf untuk mencari bagian yang diperbaiki. | Paragraf dipasangkan antarversi (Jaccard ≥ 0,6 di bab yang sama) dan perubahannya ditampilkan kata per kata. |
| Catatan revisi tercecer di chat dan email. | Catatan menempel pada paragraf dan ikut pindah ke paragraf pasangannya di versi berikutnya. |
| Klaim “sudah direvisi” sulit dicek. | Sidik teks paragraf dibandingkan; klaim pada paragraf yang tidak berubah diberi peringatan. |
| Persiapan seminar proposal tidak terarah. | Kartu latihan dari skripsi sendiri dan bank pertanyaan dosen, diulang dengan sistem Leitner. |

## Fitur

- **Coba tanpa akun**: peraga di beranda menghitung perubahan kalimat yang diketik pengunjung dengan kode pencocokan yang sama seperti aplikasinya.
- **Mahasiswa**: impor `.docx` atau menulis di editor berformat A4, riwayat versi, unduh `.docx`, menandai catatan yang sudah diperbaiki, mengajukan jadwal bimbingan, mencetak kartu bimbingan, latihan sempro dengan perkembangan per bab.
- **Dosen**: daftar perubahan per versi, catatan pada paragraf (bisa diubah atau dihapus sebelum ditanggapi), menerima atau mengembalikan klaim, riwayat setiap catatan, jadwal bimbingan dengan ringkasan, status ACC, bank pertanyaan.
- **Admin prodi**: kelola akun dan reset kata sandi, daftarkan skripsi, ganti pembimbing, kelola bank pertanyaan.
- **Mahasiswa dan dosen**: panel kabar terbaru di dashboard berisi versi baru, catatan, dan klaim dari pihak lain.
- **Semua peran**: ganti kata sandi sendiri, tanda “baru” pada skripsi yang ada kegiatannya sejak kunjungan terakhir.
- **Koma**, kucing ReVisit: mengintip dari kiri, kanan, dan atas halaman (bisa disembunyikan), dan di dashboard mahasiswa mengajak menebak kata yang dia duduki di paragraf skripsi sendiri. Telinganya tanda sisipkan (^) dari logo, ekornya tanda koma.
- **Halaman publik**: beranda, [tentang](app/(publik)/tentang/page.tsx), dan [panduan](app/(publik)/panduan/page.tsx) per peran.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Aplikasi | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Tampilan | Tailwind CSS 4, shadcn/ui, Lucide |
| Data | PostgreSQL (Supabase) melalui Prisma 7 |
| Berkas | Supabase Storage privat dengan signed URL |
| Autentikasi | Auth.js v5 (credentials, bcrypt), akses per peran |
| Dokumen | mammoth (baca `.docx`), docx (buat `.docx`) |
| Validasi & uji | Zod, Vitest |
| AI (opsional) | Groq API untuk soal latihan tambahan |

## Struktur proyek

```
app/
  (publik)/          beranda, /tentang, /panduan (header dan footer bersama)
  (dashboard)/       halaman mahasiswa, dosen, admin, akun, skripsi, jadwal, latihan
  api/               unduh .docx per versi, unggah dan tampilkan gambar skripsi
  masuk/             halaman login
components/          komponen UI bersama (page-head, role-tab, activity-list); components/landing untuk beranda, components/koma untuk maskot
lib/
  services/          logika bisnis dan pemeriksaan akses, satu-satunya pintu ke database
  matching/          normalisasi teks, kemiripan Jaccard, pemasangan paragraf, diff kata
  docx/              parsing dan pembuatan .docx
  practice/          kartu isian, jadwal Leitner, dan perkembangan per bab
  koma/              sapaan Koma dan ronde tebak kata
  auth/  storage/  ai/  editor/  revision/  landing/
prisma/              skema, migrasi, dan data contoh (demo-data.ts)
proxy.ts             pengalihan cepat berdasarkan peran sebelum halaman dirender
```

Setiap halaman dan Server Action memanggil `lib/services`, yang memeriksa peran dan
kepemilikan skripsi sebelum membaca atau menulis data. Logika murni (pencocokan,
diff, parsing, latihan) berada di `lib/` dan diuji dengan Vitest.

## Menjalankan secara lokal

### Prasyarat

- Node.js 20 atau lebih baru
- pnpm 10 (`corepack enable`)
- Proyek [Supabase](https://supabase.com) (database PostgreSQL dan Storage)

### Langkah

1. Pasang dependensi. Prisma Client dibuat otomatis setelah instalasi.

   ```bash
   pnpm install
   ```

2. Salin contoh environment lalu isi nilainya.

   ```bash
   cp .env.example .env
   ```

   | Variabel | Keterangan |
   | --- | --- |
   | `DATABASE_URL` | Supabase transaction pooler (port 6543), dipakai aplikasi |
   | `DIRECT_URL` | Supabase session pooler (port 5432), dipakai migrasi dan seed |
   | `AUTH_SECRET` | `node -e "console.log(crypto.randomBytes(32).toString('base64'))"` |
   | `SUPABASE_URL` | URL proyek Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | Service role key, hanya dipakai di server |
   | `DEMO_MODE` | Opsional; isi `1` di situs demo untuk menampilkan tombol akun contoh dan mengunci datanya |
   | `GROQ_API_KEY` | Opsional; jika kosong, pembuatan soal dengan AI disembunyikan |

3. Di Supabase Storage, buat bucket **privat** bernama `drafts`.

4. Jalankan migrasi dan isi data contoh.

   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```

5. Jalankan server pengembangan, lalu buka <http://localhost:3000>.

   ```bash
   pnpm dev
   ```

### Akun contoh

Semua akun dari `pnpm db:seed` memakai kata sandi `revisit123`.

| Peran | Email |
| --- | --- |
| Admin | `admin@revisit.test` |
| Dosen | `nailah@revisit.test` |
| Mahasiswa, sedang revisi | `arif@revisit.test` |
| Mahasiswa, siap sempro | `salsa@revisit.test` |

Data contoh berisi lima mahasiswa dengan keadaan berbeda: menunggu tinjauan, catatan
dikembalikan, draf pertama, belum ada draf, dan sudah ACC sempro. Dengan `DEMO_MODE=1`,
halaman masuk menampilkan tombol untuk langsung masuk sebagai tiga akun selain admin.

Setelah demo dipakai banyak orang, kembalikan ke keadaan awal dengan `pnpm db:demo`.
Perintah ini hanya menghapus dan mengisi ulang skripsi contoh. Untuk situs yang bisa
diakses umum, ganti dulu kata sandi akun admin contoh sebelum menyalakan `DEMO_MODE`.

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `pnpm dev` | Server pengembangan |
| `pnpm build` / `pnpm start` | Build dan jalankan versi produksi |
| `pnpm test` | Unit test (Vitest) |
| `pnpm typecheck` | Pemeriksaan tipe TypeScript |
| `pnpm lint` | ESLint |
| `pnpm db:migrate` | Terapkan migrasi Prisma |
| `pnpm db:seed` | Isi data contoh; data yang sudah ada tidak ditimpa |
| `pnpm db:demo` | Kembalikan skripsi contoh ke keadaan awal |

## Deploy

Aplikasi dapat di-deploy ke Vercel. Isi variabel environment yang sama seperti di
atas, lalu jalankan `pnpm db:migrate` sekali terhadap database produksi.
