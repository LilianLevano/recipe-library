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

apiKeyRouter.get("/", requireAdminKey, getAllKeys);
apiKeyRouter.post(
  "/",
  requireAdminKey,
  validate({ body: createApiKeySchema }),
  postKey,
);
apiKeyRouter.delete(
  "/:id",
  requireAdminKey,
  validate({ params: idParamsSchema }),
  deleteKey,
);