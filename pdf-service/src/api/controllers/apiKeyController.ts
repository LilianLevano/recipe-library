import type { Request, Response } from "express";
import {
  addApiKey,
  getApiKeys,
  revokeApiKey,
} from "../../business/apiKeyService";

// GET /keys
export async function getAllKeys(_req: Request, res: Response) {
  const keys = await getApiKeys();

  return res.status(200).json({ apiKeys: keys });
}

// POST /keys
export async function postKey(req: Request, res: Response) {
  const apiKey = await addApiKey(req.body.name);

  return res.status(201).json({ apiKey });
}

// DELETE /keys/:id
export async function deleteKey(req: Request, res: Response) {
  const id = Number(req.params.id);
  await revokeApiKey(id);
  return res.status(204).send();
}
