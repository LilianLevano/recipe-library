import { Router } from "express";
import { pdfLimiter } from "../middlewares/rateLimiters";
import { requireAuth } from "../middlewares/requireAuth";
import { validate } from "../middlewares/validate";
import {
  pdfJobBodySchema,
  pdfJobIdParamsSchema,
} from "../schemas/pdfJobSchemas";
import {
  downloadPdfFile,
  getPdfJobById,
  postPdfJob,
} from "../controllers/pdfJobController";

// /api/pdf/jobs: logged-in users only, the gateway adds the API key itself
export const pdfJobRouter = Router();

// Only creating a PDF is limited: asking for the status many times is normal
pdfJobRouter.post(
  "/",
  requireAuth,
  pdfLimiter,
  validate({ body: pdfJobBodySchema }),
  postPdfJob,
);
pdfJobRouter.get(
  "/:id",
  requireAuth,
  validate({ params: pdfJobIdParamsSchema }),
  getPdfJobById,
);
pdfJobRouter.get(
  "/:id/pdf",
  requireAuth,
  validate({ params: pdfJobIdParamsSchema }),
  downloadPdfFile,
);
