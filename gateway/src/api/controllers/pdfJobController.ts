import type { Request, Response } from "express";
import { addPdfJob, getPdfFile, getPdfJob } from "../../business/pdfJobService";

// POST /api/pdf/jobs
export async function postPdfJob(req: Request, res: Response) {
  const job = await addPdfJob(req.body.type, req.body.recipeIds);

  res.location(`/api/pdf/jobs/${job.id}`);

  return res.status(202).json({ job });
}

// GET /api/pdf/jobs/:id
export async function getPdfJobById(req: Request, res: Response) {
  const id = String(req.params.id);

  const job = await getPdfJob(id);

  return res.status(200).json({ job });
}

// GET /api/pdf/jobs/:id/pdf
export async function downloadPdfFile(req: Request, res: Response) {
  const id = String(req.params.id);

  const pdf = await getPdfFile(id);

  res.setHeader("Content-type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="recipe-library-${id}.pdf"`,
  );

  return res.status(200).send(pdf);
}
