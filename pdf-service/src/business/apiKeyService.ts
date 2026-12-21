import crypto from "node:crypto";
import { HttpError } from "../api/errors/HttpError";
import {
  createApiKey,
  findAllApiKeys,
  findApiKeyByHash,
  findApiKeyById,
  setApiKeyLastUsed,
  setApiKeyRevoked,
} from "../data/apiKeyRepository";
import { type ApiKey } from "../generated/prisma/client";

const API_KEY_NOT_FOUND = "API key not found";

// What the API shows about a key: everything except keyHash
export type ApiKeyInfo = {
  id: number;
  name: string;
  prefix: string;
  createdAt: Date;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
};

// Returned only once, right after creation: the info plus the raw key
export type NewApiKey = ApiKeyInfo & { key: string };

// A new random key
function generateRawKey(): string {
  const randomPart = crypto.randomBytes(24).toString("hex");
  return "pdf_" + randomPart;
}

// SHA-256 fingerprint: always the same for the same key
export function hashKey(rawKey: string): string {
  const hash = crypto.createHash("sha256");
  hash.update(rawKey);
  return hash.digest("hex");
}

// Removes keyHash before anything leaves the service
function toApiKeyInfo(apiKey: ApiKey): ApiKeyInfo {
  return {
    id: apiKey.id,
    name: apiKey.name,
    prefix: apiKey.prefix,
    createdAt: apiKey.createdAt,
    lastUsedAt: apiKey.lastUsedAt,
    revokedAt: apiKey.revokedAt,
  };
}

// POST /keys
export async function addApiKey(name: string): Promise<NewApiKey> {
  const rawKey = generateRawKey();
  const prefix = rawKey.slice(0, 12);
  const keyHash = hashKey(rawKey);

  // Only the hash is saved: the raw key never reaches the database
  const apiKey = await createApiKey({ name, prefix, keyHash });

  const info = toApiKeyInfo(apiKey);

  // The only moment the raw key is ever shown
  return { ...info, key: rawKey };
}

// GET /keys
export async function getApiKeys(): Promise<ApiKeyInfo[]> {
  const apiKeys = await findAllApiKeys();

  return apiKeys.map((apiKey) => toApiKeyInfo(apiKey));
}

// DELETE /keys/:id
export async function revokeApiKey(id: number): Promise<void> {
  const apiKey = await findApiKeyById(id);

  if (apiKey === null) {
    throw new HttpError(404, API_KEY_NOT_FOUND);
  }

  // Already revoked: change nothing, so the first revocation date is kept
  if (apiKey.revokedAt !== null) {
    return;
  }

  await setApiKeyRevoked(id);
}

// Used by requireApiKey: true when the key exists and is not revoked.
// The master key is checked in the middleware: it is not in the database
export async function checkApiKey(rawKey: string): Promise<boolean> {
  const keyHash = hashKey(rawKey);
  const apiKey = await findApiKeyByHash(keyHash);

  if (apiKey === null) {
    return false;
  }

  if (apiKey.revokedAt !== null) {
    return false;
  }

  await setApiKeyLastUsed(apiKey.id);
  return true;
}
