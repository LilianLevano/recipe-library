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

apiKeyRouter.get("/", requireAuth, requireRole("admin"), getAllApiKeys);
apiKeyRouter.post(
  "/",
  requireAuth,
  requireRole("admin"),
  validate({ body: apiKeyBodySchema }),
  postApiKey,
);
apiKeyRouter.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  validate({ params: apiKeyIdParamsSchema }),
  deleteApiKeyById,
);
