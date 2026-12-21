import type { Request, Response } from "express";
import {
  addApiKey,
  listApiKeys,
  revokeApiKey,
} from "../../business/apiKeyAdminService";

// GET /api/admin/api-keys
export async function getAllApiKeys(_req: Request, res: Response) {
  const apiKeys = await listApiKeys();

  return res.status(200).json({ apiKeys });
}

// POST /api/admin/api-keys
export async function postApiKey(req: Request, res: Response) {
  const apiKey = await addApiKey(req.body.name);

  return res.status(201).json({ apiKey });
}

// DELETE /api/admin/api-keys/:id
export async function deleteApiKeyById(req: Request, res: Response) {
  const id = Number(req.params.id);
  await revokeApiKey(id);

  return res.status(204).send();
}
