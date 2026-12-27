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

/**
 * @openapi
 * /jobs:
 *   post:
 *     tags: [PDF-service (external)]
 *     servers:
 *       - url: http://localhost:3002
 *     summary: Start making a PDF
 *     description: The client sends the full recipes, because this service does not know our database.
 *     security:
 *       - apiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, recipes]
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [recipe, shoppingList]
 *                 example: shoppingList
 *               recipes:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 10
 *                 items:
 *                   type: object
 *                   required: [title, ingredients]
 *                   properties:
 *                     title:
 *                       type: string
 *                       maxLength: 200
 *                       example: Pancakes
 *                     servings:
 *                       type: integer
 *                       minimum: 1
 *                       example: 4
 *                     prepTimeMinutes:
 *                       type: integer
 *                       minimum: 1
 *                       example: 20
 *                     instructions:
 *                       type: string
 *                       example: Mix everything and bake in a hot pan.
 *                     ingredients:
 *                       type: array
 *                       minItems: 1
 *                       items:
 *                         type: object
 *                         required: [name]
 *                         properties:
 *                           name:
 *                             type: string
 *                             example: flour
 *                           quantity:
 *                             type: number
 *                             nullable: true
 *                             example: 250
 *                           unit:
 *                             type: string
 *                             nullable: true
 *                             example: g
 *     responses:
 *       202:
 *         description: Job accepted, the PDF is not ready yet
 *         headers:
 *           Location:
 *             description: Where to ask for the status of the job
 *             schema:
 *               type: string
 *               example: /jobs/3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b
 *         content:
 *           application/json:
 *             example:
 *               job:
 *                 id: 3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b
 *                 type: shoppingList
 *                 status: pending
 *                 error: null
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *                 finishedAt: null
 *       400:
 *         description: Invalid body
 *       401:
 *         description: No X-API-Key header
 *       403:
 *         description: Unknown or revoked API key
 */
pdfJobRouter.post(
  "/",
  requireApiKey,
  validate({ body: createPdfJobSchema }),
  postJob,
);

/**
 * @openapi
 * /jobs/{id}:
 *   get:
 *     tags: [PDF-service (external)]
 *     servers:
 *       - url: http://localhost:3002
 *     summary: Get the status of a PDF job
 *     description: The status is pending, done or failed. When it failed, error says why.
 *     security:
 *       - apiKeyAuth: []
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
 *                 error: null
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *                 finishedAt: "2026-12-27T13:00:03.000Z"
 *       400:
 *         description: The id is not a UUID
 *       401:
 *         description: No X-API-Key header
 *       403:
 *         description: Unknown or revoked API key
 *       404:
 *         description: PDF job not found
 */
pdfJobRouter.get(
  "/:id",
  requireApiKey,
  validate({ params: jobIdParamsSchema }),
  getJob,
);

/**
 * @openapi
 * /jobs/{id}/pdf:
 *   get:
 *     tags: [PDF-service (external)]
 *     servers:
 *       - url: http://localhost:3002
 *     summary: Download the PDF of a job
 *     security:
 *       - apiKeyAuth: []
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
 *         description: No X-API-Key header
 *       403:
 *         description: Unknown or revoked API key
 *       404:
 *         description: PDF job not found
 *       409:
 *         description: The PDF is not ready yet, or making it failed
 */
pdfJobRouter.get(
  "/:id/pdf",
  requireApiKey,
  validate({ params: jobIdParamsSchema }),
  downloadPdf,
);
