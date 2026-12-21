-- CreateEnum
CREATE TYPE "PdfJobType" AS ENUM ('recipe', 'shoppingList');

-- CreateEnum
CREATE TYPE "PdfJobStatus" AS ENUM ('pending', 'done', 'failed');

-- CreateTable
CREATE TABLE "pdf_jobs" (
    "id" TEXT NOT NULL,
    "type" "PdfJobType" NOT NULL,
    "status" "PdfJobStatus" NOT NULL DEFAULT 'pending',
    "pdf" BYTEA,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "pdf_jobs_pkey" PRIMARY KEY ("id")
);
