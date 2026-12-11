-- CreateEnum
CREATE TYPE "Role" AS ENUM ('MAHASISWA', 'DOSEN', 'ADMIN');

-- CreateEnum
CREATE TYPE "ThesisStatus" AS ENUM ('BIMBINGAN', 'ACC_SEMPRO', 'ACC_SIDANG');

-- CreateEnum
CREATE TYPE "VersionSource" AS ENUM ('UPLOAD', 'EDITOR');

-- CreateEnum
CREATE TYPE "MatchType" AS ENUM ('UNCHANGED', 'MODIFIED', 'NEW');

-- CreateEnum
CREATE TYPE "RevisionStatus" AS ENUM ('TERBUKA', 'DIKLAIM', 'DITERIMA', 'DITOLAK');

-- CreateEnum
CREATE TYPE "RevisionAction" AS ENUM ('DIBUAT', 'DIKLAIM', 'DITERIMA', 'DITOLAK');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('DIAJUKAN', 'DISETUJUI', 'SELESAI', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "CardSource" AS ENUM ('REVISI', 'BANK', 'ISIAN', 'AI');

-- CreateEnum
CREATE TYPE "PracticeResult" AS ENUM ('BISA', 'RAGU', 'BELUM');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "nimNidn" TEXT NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Thesis" (
    "id" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "mahasiswaId" TEXT NOT NULL,
    "dosenId" TEXT NOT NULL,
    "status" "ThesisStatus" NOT NULL DEFAULT 'BIMBINGAN',

    CONSTRAINT "Thesis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Version" (
    "id" TEXT NOT NULL,
    "thesisId" TEXT NOT NULL,
    "nomor" INTEGER NOT NULL,
    "sumber" "VersionSource" NOT NULL,
    "fileKey" TEXT,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "catatanMahasiswa" TEXT,

    CONSTRAINT "Version_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Paragraph" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "bab" INTEGER NOT NULL,
    "urutan" INTEGER NOT NULL,
    "teks" TEXT NOT NULL,
    "teksNormal" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "matchedFromId" TEXT,
    "matchType" "MatchType" NOT NULL DEFAULT 'NEW',

    CONSTRAINT "Paragraph_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionItem" (
    "id" TEXT NOT NULL,
    "thesisId" TEXT NOT NULL,
    "paragraphId" TEXT NOT NULL,
    "kutipan" TEXT NOT NULL,
    "komentar" TEXT NOT NULL,
    "status" "RevisionStatus" NOT NULL DEFAULT 'TERBUKA',
    "versiDibuat" INTEGER NOT NULL,
    "orphan" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RevisionItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionEvent" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "aktorId" TEXT NOT NULL,
    "aksi" "RevisionAction" NOT NULL,
    "catatan" TEXT,
    "versionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevisionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "thesisId" TEXT NOT NULL,
    "tanggal" DATE NOT NULL,
    "slotMulai" TEXT NOT NULL,
    "slotSelesai" TEXT NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'DIAJUKAN',
    "ringkasan" TEXT,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionTemplate" (
    "id" TEXT NOT NULL,
    "bab" INTEGER NOT NULL,
    "pertanyaan" TEXT NOT NULL,
    "dibuatOlehId" TEXT NOT NULL,

    CONSTRAINT "QuestionTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyCard" (
    "id" TEXT NOT NULL,
    "thesisId" TEXT NOT NULL,
    "sumber" "CardSource" NOT NULL,
    "bab" INTEGER NOT NULL,
    "depan" TEXT NOT NULL,
    "belakang" TEXT NOT NULL,
    "paragraphId" TEXT,
    "kotak" INTEGER NOT NULL DEFAULT 1,
    "jadwalUlang" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudyCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeAttempt" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "hasil" "PracticeResult" NOT NULL,
    "durasiDetik" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PracticeAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_nimNidn_key" ON "User"("nimNidn");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "Thesis_mahasiswaId_idx" ON "Thesis"("mahasiswaId");

-- CreateIndex
CREATE INDEX "Thesis_dosenId_idx" ON "Thesis"("dosenId");

-- CreateIndex
CREATE INDEX "Thesis_status_idx" ON "Thesis"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Version_thesisId_nomor_key" ON "Version"("thesisId", "nomor");

-- CreateIndex
CREATE INDEX "Paragraph_matchedFromId_idx" ON "Paragraph"("matchedFromId");

-- CreateIndex
CREATE UNIQUE INDEX "Paragraph_versionId_urutan_key" ON "Paragraph"("versionId", "urutan");

-- CreateIndex
CREATE INDEX "RevisionItem_thesisId_status_idx" ON "RevisionItem"("thesisId", "status");

-- CreateIndex
CREATE INDEX "RevisionItem_paragraphId_idx" ON "RevisionItem"("paragraphId");

-- CreateIndex
CREATE INDEX "RevisionEvent_itemId_idx" ON "RevisionEvent"("itemId");

-- CreateIndex
CREATE INDEX "RevisionEvent_aktorId_idx" ON "RevisionEvent"("aktorId");

-- CreateIndex
CREATE INDEX "RevisionEvent_versionId_idx" ON "RevisionEvent"("versionId");

-- CreateIndex
CREATE INDEX "Session_thesisId_status_idx" ON "Session"("thesisId", "status");

-- CreateIndex
CREATE INDEX "QuestionTemplate_bab_idx" ON "QuestionTemplate"("bab");

-- CreateIndex
CREATE INDEX "QuestionTemplate_dibuatOlehId_idx" ON "QuestionTemplate"("dibuatOlehId");

-- CreateIndex
CREATE INDEX "StudyCard_thesisId_jadwalUlang_idx" ON "StudyCard"("thesisId", "jadwalUlang");

-- CreateIndex
CREATE INDEX "StudyCard_paragraphId_idx" ON "StudyCard"("paragraphId");

-- CreateIndex
CREATE INDEX "PracticeAttempt_cardId_idx" ON "PracticeAttempt"("cardId");

-- AddForeignKey
ALTER TABLE "Thesis" ADD CONSTRAINT "Thesis_mahasiswaId_fkey" FOREIGN KEY ("mahasiswaId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Thesis" ADD CONSTRAINT "Thesis_dosenId_fkey" FOREIGN KEY ("dosenId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Version" ADD CONSTRAINT "Version_thesisId_fkey" FOREIGN KEY ("thesisId") REFERENCES "Thesis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paragraph" ADD CONSTRAINT "Paragraph_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "Version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Paragraph" ADD CONSTRAINT "Paragraph_matchedFromId_fkey" FOREIGN KEY ("matchedFromId") REFERENCES "Paragraph"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionItem" ADD CONSTRAINT "RevisionItem_thesisId_fkey" FOREIGN KEY ("thesisId") REFERENCES "Thesis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionItem" ADD CONSTRAINT "RevisionItem_paragraphId_fkey" FOREIGN KEY ("paragraphId") REFERENCES "Paragraph"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEvent" ADD CONSTRAINT "RevisionEvent_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "RevisionItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEvent" ADD CONSTRAINT "RevisionEvent_aktorId_fkey" FOREIGN KEY ("aktorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionEvent" ADD CONSTRAINT "RevisionEvent_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "Version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_thesisId_fkey" FOREIGN KEY ("thesisId") REFERENCES "Thesis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionTemplate" ADD CONSTRAINT "QuestionTemplate_dibuatOlehId_fkey" FOREIGN KEY ("dibuatOlehId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyCard" ADD CONSTRAINT "StudyCard_thesisId_fkey" FOREIGN KEY ("thesisId") REFERENCES "Thesis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyCard" ADD CONSTRAINT "StudyCard_paragraphId_fkey" FOREIGN KEY ("paragraphId") REFERENCES "Paragraph"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeAttempt" ADD CONSTRAINT "PracticeAttempt_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "StudyCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
