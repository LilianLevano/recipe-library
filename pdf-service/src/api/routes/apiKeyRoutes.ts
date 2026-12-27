import { Router } from "express";
import { requireAdminKey } from "../middlewares/requireAdminKey";
import { validate } from "../middlewares/validate";
import { createApiKeySchema, idParamsSchema } from "../schemas/apiKeySchemas";
import {
  deleteKey,
  getAllKeys,
  postKey,
} from "../controllers/apiKeyController";

// /keys: only the master key may manage keys (requireAdminKey always comes first)
export const apiKeyRouter = Router();

/**
 * @openapi
 * /keys:
 *   get:
 *     tags: [PDF-service (external)]
 *     servers:
 *       - url: http://localhost:3002
 *     summary: List all API keys (master key)
 *     description: Only the first characters (prefix) are shown, never the full key.
 *     security:
 *       - apiKeyAuth: []
 *     responses:
 *       200:
 *         description: All keys, also the revoked ones
 *         content:
 *           application/json:
 *             example:
 *               apiKeys:
 *                 - id: 1
 *                   name: my-app
 *                   prefix: pdf_3f9a1c2e
 *                   createdAt: "2026-12-27T13:00:00.000Z"
 *                   lastUsedAt: null
 *                   revokedAt: null
 *       401:
 *         description: No X-API-Key header
 *       403:
 *         description: This is not the master key
 */
apiKeyRouter.get("/", requireAdminKey, getAllKeys);

/**
 * @openapi
 * /keys:
 *   post:
 *     tags: [PDF-service (external)]
 *     servers:
 *       - url: http://localhost:3002
 *     summary: Create an API key (master key)
 *     description: The full key is only shown in this response. Copy it right away.
 *     security:
 *       - apiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 50
 *                 example: my-app
 *     responses:
 *       201:
 *         description: Key created
 *         content:
 *           application/json:
 *             example:
 *               apiKey:
 *                 id: 1
 *                 name: my-app
 *                 prefix: pdf_3f9a1c2e
 *                 createdAt: "2026-12-27T13:00:00.000Z"
 *                 lastUsedAt: null
 *                 revokedAt: null
 *                 key: pdf_3f9a1c2e...
 *       400:
 *         description: The name is missing or too long
 *       401:
 *         description: No X-API-Key header
 *       403:
 *         description: This is not the master key
 */
apiKeyRouter.post(
  "/",
  requireAdminKey,
  validate({ body: createApiKeySchema }),
  postKey,
);

/**
 * @openapi
 * /keys/{id}:
 *   delete:
 *     tags: [PDF-service (external)]
 *     servers:
 *       - url: http://localhost:3002
 *     summary: Revoke an API key (master key)
 *     description: The key stays in the list with a revokedAt date, but it no longer works.
 *     security:
 *       - apiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *     responses:
 *       204:
 *         description: Key revoked (empty response), also when it was already revoked
 *       400:
 *         description: The id is not a positive whole number
 *       401:
 *         description: No X-API-Key header
 *       403:
 *         description: This is not the master key
 *       404:
 *         description: API key not found
 */
apiKeyRouter.delete(
  "/:id",
  requireAdminKey,
  validate({ params: idParamsSchema }),
  deleteKey,
);