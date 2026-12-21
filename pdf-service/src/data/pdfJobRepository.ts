import { type PdfJob, type PdfJobType } from "../generated/prisma/client";
import { prisma } from "./prisma";

// Inserts a new job: status is "pending" by default
export async function createPdfJob(type: PdfJobType): Promise<PdfJob> {
  const job = await prisma.pdfJob.create({ data: { type } });

  return job;
}

export async function findPdfJobById(id: string): Promise<PdfJob | null> {
  const job = await prisma.pdfJob.findUnique({ where: { id } });
  return job;
}

// The PDF is ready: save it and close the job
export async function setPdfJobDone(id: string, pdf: Buffer): Promise<void> {
  const job = await prisma.pdfJob.update({
    where: { id },
    data: { status: "done", pdf: new Uint8Array(pdf), finishedAt: new Date() },
  });
}

// Something went wrong: keep the message and close the job
export async function setPdfJobFailed(
  id: string,
  error: string,
): Promise<void> {
  await prisma.pdfJob.update({
    where: { id },
    data: { status: "failed", error: error, finishedAt: new Date() },
  });
}
