<div align="center">

<img src="app/icon.svg" alt="Logo ReVisit" width="72" height="72">

# ReVisit

**Tinjau yang berubah, bukan seluruh skripsi.**

Web bimbingan skripsi yang memasangkan setiap paragraf dengan versi sebelumnya.<br>
Dosen langsung melihat apa yang diperbaiki, dan catatan revisi ikut pindah ke versi baru.

### [Buka demo: revisit.naithef.my.id](https://revisit.naithef.my.id/)

[Tampilan](#tampilan) · [Cara kerja](#cara-kerja) · [Fitur](#fitur) · [Arsitektur](#arsitektur) · [Jalankan secara lokal](#menjalankan-secara-lokal)

<img src="docs/screenshots/beranda.webp" alt="Beranda ReVisit dengan contoh halaman skripsi yang dikoreksi" width="100%">

</div>

## Coba dalam satu menit

1. **Tanpa akun:** buka [beranda](https://revisit.naithef.my.id/#coba), ubah satu kalimat, dan lihat apa yang muncul di layar dosen.
2. **Dengan akun contoh:** buka [halaman masuk](https://revisit.naithef.my.id/masuk), lalu tekan salah satu tombol di bawah “Hanya ingin mencoba?”. Tidak perlu mengetik kata sandi.

| Tombol | Yang bisa dicoba |
| --- | --- |
| Dosen pembimbing | Meninjau klaim perbaikan, menerima atau mengembalikannya, menulis catatan |
| Mahasiswa, sedang revisi | Membaca catatan dosen, memperbaiki di editor, mengirim versi baru |
| Mahasiswa, siap sempro | Berlatih tanya jawab dari isi skripsi sendiri |

## Masalah yang diselesaikan

Sebelum membangun ReVisit, kami mewawancarai tiga alumni dari Kedokteran, Akuntansi, dan
Teknik Kimia. Bidangnya berbeda, keluhan bimbingannya sama.

| Masalah | Jawaban ReVisit |
| --- | --- |
| Dosen membaca ulang seluruh draf untuk mencari bagian yang diperbaiki. | Hanya paragraf yang berubah yang ditampilkan, dengan perbedaan kata per kata. |
| Catatan revisi tercecer di chat, email, dan kertas. | Catatan menempel pada paragrafnya dan ikut pindah ke versi berikutnya. |
| Klaim “sudah direvisi” sulit dicek. | Klaim pada paragraf yang teksnya sama persis langsung diberi peringatan. |
| Persiapan seminar proposal tidak terarah. | Kartu latihan disusun dari skripsi sendiri, catatan dosen, dan bank pertanyaan. |

## Tampilan

### Dosen hanya membaca yang berubah

Merah dihapus, hijau ditambahkan. Klaim kedua diberi peringatan karena paragrafnya tidak berubah.

<img src="docs/screenshots/perubahan.webp" alt="Daftar klaim perbaikan dengan kata yang dihapus dan ditambahkan disorot" width="100%">

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/dashboard-dosen.webp" alt="Dashboard dosen"><br><b>Dashboard dosen.</b> Yang menunggu tanggapan tampil teratas.</td>
    <td width="50%"><img src="docs/screenshots/dashboard-mahasiswa.webp" alt="Dashboard mahasiswa"><br><b>Dashboard mahasiswa.</b> Langkah berikutnya dan kemajuan catatan.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/editor.webp" alt="Editor skripsi berformat A4"><br><b>Editor A4.</b> Menulis langsung dengan format naskah skripsi.</td>
    <td><img src="docs/screenshots/catatan.webp" alt="Naskah dengan panel komentar pembimbing"><br><b>Catatan pada paragraf.</b> Bernomor dan berwarna sesuai status.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/latihan.webp" alt="Kartu latihan seminar proposal"><br><b>Latihan sempro.</b> Pertanyaan dipasangkan dengan paragraf sendiri.</td>
    <td><img src="docs/screenshots/peraga.webp" alt="Peraga perbandingan kalimat di beranda"><br><b>Peraga di beranda.</b> Dihitung langsung saat pengunjung mengetik.</td>
  </tr>
</table>

<details>
<summary><b>Tampilan di ponsel</b></summary>
<br>
<p align="center">
  <img src="docs/screenshots/hp-beranda.webp" alt="Beranda di layar ponsel" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/hp-perubahan.webp" alt="Daftar perubahan di layar ponsel" width="260">
</p>
</details>

## Cara kerja

```mermaid
flowchart LR
  A["Mahasiswa<br>kirim versi baru"] --> B["ReVisit<br>pasangkan paragraf"]
  B --> C["Dosen<br>baca yang berubah,<br>tulis catatan"]
  C --> E["Mahasiswa<br>perbaiki, lalu<br>klaim selesai"]
  E --> F{"Sudah sesuai?"}
  F -- "Belum" --> E
  F -- "Diterima" --> G["ACC dan<br>latihan sempro"]
```

Paragraf versi baru dicocokkan dengan versi lama dalam tiga tahap. Setiap paragraf lama
hanya bisa dipasangkan satu kali.

1. **Petunjuk editor.** Versi yang ditulis di editor sudah membawa asal tiap paragrafnya.
2. **Teks identik.** Paragraf dengan sidik teks (hash) yang sama dipasangkan berurutan.
3. **Kemiripan kata.** Sisanya dibandingkan di bab yang sama dengan koefisien Jaccard, J = \|A ∩ B\| / \|A ∪ B\|. Pasangan dengan skor minimal 0,6 diambil dari yang tertinggi.

Paragraf tanpa pasangan dianggap baru. Jika paragraf lama hilang, catatannya ditandai
terlepas, bukan ikut terhapus. Kodenya ada di [`lib/matching/match.ts`](lib/matching/match.ts).

## Fitur

| Peran | Yang bisa dilakukan |
| --- | --- |
| **Mahasiswa** | Impor `.docx` atau menulis di editor A4, melihat riwayat versi, mengunduh `.docx`, menandai catatan yang sudah diperbaiki, mengajukan jadwal, mencetak kartu bimbingan, dan berlatih sempro dengan perkembangan per bab |
| **Dosen** | Meninjau perubahan per versi, menulis catatan pada paragraf, menerima atau mengembalikan klaim, melihat riwayat setiap catatan, mengelola jadwal dengan ringkasan, memberi ACC, dan mengisi bank pertanyaan |
| **Admin prodi** | Mengelola akun dan kata sandi, mendaftarkan skripsi, mengganti pembimbing, dan merapikan bank pertanyaan |

Mahasiswa dan dosen juga punya panel **Kabar terbaru** berisi versi baru, catatan, dan klaim
dari pihak lain. Semua halaman mendukung mode gelap dan layar ponsel.

**Koma**, kucing ReVisit, menemani di setiap halaman dan mengajak menebak kata dari skripsi
sendiri. Telinganya tanda sisipkan (^), ekornya tanda koma. Dia bisa disembunyikan.

## Arsitektur

```mermaid
flowchart TB
  U["Browser"] --> N["Next.js 16<br>halaman dan Server Actions"]
  N --> S["lib/services<br>cek peran dan kepemilikan skripsi"]
  S --> L["Logika murni<br>matching, docx, practice"]
  S --> P[("PostgreSQL<br>lewat Prisma")]
  S --> B[("Supabase Storage<br>privat")]
  U -. "unggah .docx lewat signed URL" .-> B
```

Setiap halaman dan Server Action melewati `lib/services`, satu-satunya pintu ke database.
Di sana peran dan kepemilikan skripsi diperiksa sebelum data dibaca atau ditulis. Logika
murni diuji dengan Vitest.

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

<details>
<summary><b>Struktur proyek</b></summary>

```
app/
  (publik)/          beranda, tentang, dan panduan
  (dashboard)/       halaman mahasiswa, dosen, admin, akun, skripsi, jadwal, latihan
  (editor)/          editor skripsi berformat A4
  api/               unduh .docx per versi, unggah dan tampilkan gambar skripsi
  masuk/             halaman masuk dan tombol akun contoh
components/
  landing/           bagian-bagian beranda
  koma/              maskot
  ui/                tombol, input, dan kartu dasar
lib/
  services/          logika bisnis dan pemeriksaan akses
  matching/          normalisasi teks, kemiripan, pemasangan paragraf, diff kata
  docx/              membaca dan membuat .docx
  skripsi/           format naskah, gambar, dan daftar pustaka
  practice/          kartu isian, jadwal Leitner, perkembangan per bab
  auth/ storage/ ai/ editor/ revision/ dashboard/ koma/ landing/
prisma/              skema, migrasi, dan data contoh
docs/screenshots/    gambar untuk README
proxy.ts             pengalihan berdasarkan peran sebelum halaman dirender
```

</details>

## Menjalankan secara lokal

**Yang dibutuhkan:** Node.js 22.13 atau lebih baru (versi LTS), pnpm 10 (`corepack enable`), dan satu
proyek [Supabase](https://supabase.com) untuk database dan penyimpanan berkas.

1. Salin repositori dan pasang dependensi. Prisma Client dibuat otomatis.

   ```bash
   git clone https://github.com/Reonnaw/ReVisit.git
   cd ReVisit
   pnpm install
   ```

2. Salin contoh environment, lalu isi nilainya.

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

4. Siapkan tabel dan data contoh.

   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```

5. Jalankan, lalu buka <http://localhost:3000>.

   ```bash
   pnpm dev
   ```

### Akun contoh di komputer sendiri

Semua akun dari `pnpm db:seed` memakai kata sandi `revisit123`.

| Peran | Email |
| --- | --- |
| Admin | `admin@revisit.test` |
| Dosen | `nailah@revisit.test` |
| Mahasiswa, sedang revisi | `arif@revisit.test` |
| Mahasiswa, siap sempro | `salsa@revisit.test` |

Data contoh berisi lima mahasiswa dengan keadaan berbeda: menunggu tinjauan, catatan
dikembalikan, draf pertama, belum ada draf, dan sudah ACC sempro.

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

1. Impor repositori ke Vercel dan isi variabel environment yang sama seperti di atas.
2. Jalankan `pnpm db:migrate` sekali terhadap database produksi.
3. Untuk situs demo, jalankan `pnpm db:seed`, **ganti kata sandi akun admin contoh**, baru isi `DEMO_MODE=1` dan deploy ulang. Setelah mode demo menyala, data akun contoh terkunci.

`pnpm db:demo` mengembalikan skripsi contoh ke keadaan awal setelah dipakai banyak orang.
Skripsi lain tidak disentuh, tetapi kata sandi semua akun contoh, termasuk admin, kembali ke
bawaan. Matikan `DEMO_MODE` sementara untuk mengganti lagi kata sandi admin.

---

<div align="center">

Karya tim **puding ngawi barat**, Universitas Negeri Surabaya<br>
IT Competition 2026 · *Empowering Innovation Through Technology* · Pendidikan dan Literasi

*Belum titik, baru koma.*

</div>
