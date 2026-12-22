import { HttpError } from "../api/errors/HttpError";
import { callPdfService, unexpectedStatus } from "./pdfClient";

export type PdfJobType = "recipe" | "shoppingList";

// One recipe, exactly what the pdf-service expects
export type PdfRecipeInput = {
  title: string;
  servings: number;
  prepTimeMinutes: number;
  instructions: string;
  ingredients: {
    name: string;
    quantity: number | null;
    unit: string | null;
  }[];
};

// A job as the pdf-service sends it (in JSON, dates arrive as text)
export type PdfJob = {
  id: string;
  type: PdfJobType;
  status: "pending" | "done" | "failed";
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
};

// POST /jobs on the pdf service
export async function sendCreatePdfJob(
  type: PdfJobType,
  recipes: PdfRecipeInput[],
): Promise<PdfJob> {
  const response = await callPdfService("POST", "/jobs", { type, recipes });

  if (response.status !== 202) {
    throw unexpectedStatus(response);
  }

  const body = await response.json();
  return body.job;
}

// GET /jobs/:id on the pdf service
export async function fetchPdfJob(id: string): Promise<PdfJob> {
  const response = await callPdfService("GET", `/jobs/${id}`);

  if (response.status === 404) {
    throw new HttpError(404, "PDF job not found");
  }

  if (response.status !== 200) {
    throw unexpectedStatus(response);
  }

  const body = await response.json();
  return body.job;
}

// GET /jobs/:id/pdf on the pdf-service: the bytes of the PDF
export async function fetchPdfFile(id: string): Promise<Buffer> {
  const response = await callPdfService("GET", `/jobs/${id}/pdf`);

  if (response.status === 404) {
    throw new HttpError(404, "PDF job not found");
  }

  if (response.status === 409) {
    const body = await response.json();
    throw new HttpError(409, body.error.message);
  }

  if (response.status !== 200) {
    throw unexpectedStatus(response);
  }

  // A PDF is bytes
  const bytes = await response.arrayBuffer();
  return Buffer.from(bytes);
}
