import { Router } from "express";
import { requireApiKey } from "../middlewares/requireApiKey";
import { validate } from "../middlewares/validate";
import {
  createPdfJobSchema,
  jobIdParamsSchema,
} from "../schemas/pdfJobSchemas";
import { downloadPdf, getJob, postJob } from "../controllers/pdfJobController";

// /jobs: any valid key (master key or a non-revoked key). requireApiKey always comes first
export const pdfJobRouter = Router();

pdfJobRouter.post(
  "/",
  requireApiKey,
  validate({ body: createPdfJobSchema }),
  postJob,
);
pdfJobRouter.get(
  "/:id",
  requireApiKey,
  validate({ params: jobIdParamsSchema }),
  getJob,
);
pdfJobRouter.get(
  "/:id/pdf",
  requireApiKey,
  validate({ params: jobIdParamsSchema }),
  downloadPdf,
);
