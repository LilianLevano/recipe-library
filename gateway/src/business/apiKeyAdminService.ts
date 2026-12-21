import {
  fetchApiKeys,
  sendCreateApiKey,
  sendRevokeApiKey,
  type ApiKeyInfo,
  type NewApiKey,
} from "../data/pdfClient";

// Thin layer: the key rules live in the pdf-service, the routes check who may ask.
// Kept so that controllers never talk to the data layer directly

// GET /api/admin/api-keys
export async function listApiKeys(): Promise<ApiKeyInfo[]> {
  const apiKeys = await fetchApiKeys();
  return apiKeys;
}

// POST /api/admin/api-keys
export async function addApiKey(name: string): Promise<NewApiKey> {
  const apiKey = await sendCreateApiKey(name);
  return apiKey;
}

// DELETE /api/admin/api-keys/:id
export async function revokeApiKey(id: number): Promise<void> {
  await sendRevokeApiKey(id);
}
