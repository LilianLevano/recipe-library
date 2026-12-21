import type { Request, Response } from "express";
import { addPdfJob, getPdfFile, getPdfJob } from "../../business/pdfJobService";

// POST /jobs
export async function postJob(req: Request, res: Response) {
  const job = await addPdfJob(req.body);
  res.location(`/jobs/${job.id}`);
  return res.status(202).json({ job });
}

// GET /jobs/:id
export async function getJob(req: Request, res: Response) {
  const id = String(req.params.id);
  const job = await getPdfJob(id);

  return res.status(200).json({ job });
}

// GET /jobs/:id/pdf
export async function downloadPdf(req: Request, res: Response) {
  const id = String(req.params.id);
  const file = await getPdfFile(id);

  const fileName =
    file.type === "recipe" ? `recipe-${id}.pdf` : `shopping-list-${id}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

  return res.status(200).send(file.pdf);
}
