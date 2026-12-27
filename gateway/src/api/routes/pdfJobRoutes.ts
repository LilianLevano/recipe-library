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

/**
 * @openapi
 * /api/pdf/jobs:
 *   post:
 *     tags: [PDF]
 *     summary: Start making a PDF
 *     description: The PDF is made in the background. Use the id of the job to ask for its status.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, recipeIds]
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [recipe, shoppingList]
 *                 example: shoppingList
 *               recipeIds:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 10
 *                 items:
 *                   type: integer
 *                 example: [1]
 *     responses:
 *       202:
 *         description: Job accepted, the PDF is not ready yet
 *         headers:
 *           Location:
 *             description: Where to ask for the status of the job
 *             schema:
 *               type: string
 *               example: /api/pdf/jobs/3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b
 *         content:
 *           application/json:
 *             example:
 *               job:
 *                 id: 3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b
 *                 type: shoppingList
 *                 status: pending
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *                 finishedAt: null
 *       400:
 *         description: Invalid type or recipeIds
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: One of the recipes does not exist
 *       429:
 *         description: More than 5 PDF requests in 10 minutes
 *       502:
 *         description: The recipe-service or the pdf-service is unavailable
 *       504:
 *         description: The recipe-service or the pdf-service did not answer within 5 seconds
 */
// Only creating a PDF is limited: asking for the status many times is normal
pdfJobRouter.post(
  "/",
  requireAuth,
  pdfLimiter,
  validate({ body: pdfJobBodySchema }),
  postPdfJob,
);

/**
 * @openapi
 * /api/pdf/jobs/{id}:
 *   get:
 *     tags: [PDF]
 *     summary: Get the status of a PDF job
 *     description: The status is pending, done or failed. Ask again until it is no longer pending.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: The job
 *         content:
 *           application/json:
 *             example:
 *               job:
 *                 id: 3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b
 *                 type: shoppingList
 *                 status: done
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *                 finishedAt: "2026-12-27T13:00:03.000Z"
 *       400:
 *         description: The id is not a UUID
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: PDF job not found
 *       502:
 *         description: The pdf-service is unavailable
 *       504:
 *         description: The pdf-service did not answer within 5 seconds
 */
pdfJobRouter.get(
  "/:id",
  requireAuth,
  validate({ params: pdfJobIdParamsSchema }),
  getPdfJobById,
);

/**
 * @openapi
 * /api/pdf/jobs/{id}/pdf:
 *   get:
 *     tags: [PDF]
 *     summary: Download the PDF of a job
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: The PDF file
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       400:
 *         description: The id is not a UUID
 *       401:
 *         description: Missing, invalid or expired token
 *       404:
 *         description: PDF job not found
 *       409:
 *         description: The PDF is not ready yet, or making it failed
 *       502:
 *         description: The pdf-service is unavailable
 *       504:
 *         description: The pdf-service did not answer within 5 seconds
 */
pdfJobRouter.get(
  "/:id/pdf",
  requireAuth,
  validate({ params: pdfJobIdParamsSchema }),
  downloadPdfFile,
);
