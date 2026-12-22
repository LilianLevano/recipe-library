import { HttpError } from "../api/errors/HttpError";
import { getPdfDelayMs } from "../config";
import {
  createPdfJob,
  findPdfJobById,
  setPdfJobDone,
  setPdfJobFailed,
} from "../data/pdfJobRepository";
import {
  type PdfJob,
  type PdfJobStatus,
  type PdfJobType,
} from "../generated/prisma/client";
import {
  buildRecipePdf,
  buildShoppingListPdf,
  type RecipeInput,
} from "./pdfDocuments";
import { publishPdfEvent } from "../data/pdfEventPublisher";

const PDF_JOB_NOT_FOUND = "PDF job not found";

// What the client sends: it is kept in memory only, never saved
export type PdfJobInput = {
  type: PdfJobType;
  recipes: RecipeInput[];
};

// What the API shows about a job: everything except the PDF bytes
export type PdfJobInfo = {
  id: string;
  type: PdfJobType;
  status: PdfJobStatus;
  error: string | null;
  createdAt: Date;
  finishedAt: Date | null;
};

// What the download route needs
export type PdfFile = {
  pdf: Buffer;
  type: PdfJobType;
};

// Waits ms milliseconds: our "this job takes a while"
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Removes the PDF bytes before anything leaves the service
function toPdfJobInfo(job: PdfJob): PdfJobInfo {
  return {
    id: job.id,
    type: job.type,
    status: job.status,
    error: job.error,
    createdAt: job.createdAt,
    finishedAt: job.finishedAt,
  };
}

// POST /jobs: save a "pending" job, start the work, answer right away
export async function addPdfJob(input: PdfJobInput): Promise<PdfJobInfo> {
  const job = await createPdfJob(input.type);

  processJob(job.id, input).catch((error) => {
    console.error(error);
  });

  return toPdfJobInfo(job);
}

// The slow part, in the background
export async function processJob(
  jobId: string,
  input: PdfJobInput,
): Promise<void> {
  try {
    await wait(getPdfDelayMs());

    let pdf: Buffer;

    if (input.type === "recipe") {
      pdf = await buildRecipePdf(input.recipes);
    } else {
      pdf = await buildShoppingListPdf(input.recipes);
    }
    await setPdfJobDone(jobId, pdf);

    publishPdfEvent({ event: "pdf.generated", jobId: jobId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await setPdfJobFailed(jobId, message);

    publishPdfEvent({ event: "pdf.failed", jobId: jobId });
  }
}

// GET /jobs/:id
export async function getPdfJob(id: string): Promise<PdfJobInfo> {
  const job = await findPdfJobById(id);

  if (job === null) {
    throw new HttpError(404, PDF_JOB_NOT_FOUND);
  }

  return toPdfJobInfo(job);
}

// GET /jobs/:id/pdf
export async function getPdfFile(id: string): Promise<PdfFile> {
  const job = await findPdfJobById(id);

  if (job === null) {
    throw new HttpError(404, PDF_JOB_NOT_FOUND);
  }

  if (job.status === "pending") {
    throw new HttpError(409, "PDF is not ready yet");
  }

  if (job.status === "failed") {
    throw new HttpError(409, "PDF generation failed");
  }

  if (job.pdf === null) {
    throw new Error("Job is done but has no PDF");
  }

  return { pdf: Buffer.from(job.pdf), type: job.type };
}
