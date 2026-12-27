import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { requireRole } from "../middlewares/requireRole";
import { validate } from "../middlewares/validate";
import { apiKeyBodySchema } from "../schemas/apiKeySchemas";
import { apiKeyIdParamsSchema } from "../schemas/paramsSchemas";
import {
  deleteApiKeyById,
  getAllApiKeys,
  postApiKey,
} from "../controllers/apiKeyController";

// /api/admin/api-keys: admins only, the gateway adds the master key itself
export const apiKeyRouter = Router();

/**
 * @openapi
 * /api/admin/api-keys:
 *   get:
 *     tags: [API keys]
 *     summary: List all API keys (admin)
 *     description: Only the first characters (prefix) are shown, never the full key.
 *     security:
 *       - bearerAuth: []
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
 *         description: Missing, invalid or expired token
 *       403:
 *         description: Logged in, but not an admin
 *       502:
 *         description: The pdf-service is unavailable
 *       504:
 *         description: The pdf-service did not answer within 5 seconds
 */
apiKeyRouter.get("/", requireAuth, requireRole("admin"), getAllApiKeys);

/**
 * @openapi
 * /api/admin/api-keys:
 *   post:
 *     tags: [API keys]
 *     summary: Create an API key (admin)
 *     description: The full key is only shown in this response. Copy it right away.
 *     security:
 *       - bearerAuth: []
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
 *         description: Missing, invalid or expired token
 *       403:
 *         description: Logged in, but not an admin
 *       502:
 *         description: The pdf-service is unavailable
 *       504:
 *         description: The pdf-service did not answer within 5 seconds
 */
apiKeyRouter.post(
  "/",
  requireAuth,
  requireRole("admin"),
  validate({ body: apiKeyBodySchema }),
  postApiKey,
);

/**
 * @openapi
 * /api/admin/api-keys/{id}:
 *   delete:
 *     tags: [API keys]
 *     summary: Revoke an API key (admin)
 *     description: The key stays in the list with a revokedAt date, but it no longer works.
 *     security:
 *       - bearerAuth: []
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
 *         description: Missing, invalid or expired token
 *       403:
 *         description: Logged in, but not an admin
 *       404:
 *         description: API key not found
 *       502:
 *         description: The pdf-service is unavailable
 *       504:
 *         description: The pdf-service did not answer within 5 seconds
 */
apiKeyRouter.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  validate({ params: apiKeyIdParamsSchema }),
  deleteApiKeyById,
);
