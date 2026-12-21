import { type ApiKey } from "../generated/prisma/client";
import { prisma } from "./prisma";

// What we save when a key is created
export type ApiKeyInput = {
  name: string;
  prefix: string;
  keyHash: string;
};

// Inserts a new key: the business layer already hashed it
export async function createApiKey(data: ApiKeyInput): Promise<ApiKey> {
  const apiKey = await prisma.apiKey.create({ data });
  return apiKey;
}

// All keys, oldest first (revoked ones too)
export async function findAllApiKeys(): Promise<ApiKey[]> {
  const apiKeys = await prisma.apiKey.findMany({
    orderBy: { id: "asc" },
  });
  return apiKeys;
}

export async function findApiKeyById(id: number): Promise<ApiKey | null> {
  const apiKey = await prisma.apiKey.findUnique({ where: { id } });
  return apiKey;
}

export async function findApiKeyByHash(
  keyHash: string,
): Promise<ApiKey | null> {
  const apiKey = await prisma.apiKey.findUnique({ where: { keyHash } });
  return apiKey;
}

// Marks the key as revoked, but is not deleted
export async function setApiKeyRevoked(id: number): Promise<void> {
  const apiKey = await prisma.apiKey.update({
    where: { id },
    data: { revokedAt: new Date() },
  });
}

// Remembers when the jey was last used
export async function setApiKeyLastUsed(id: number): Promise<void> {
  const apiKey = await prisma.apiKey.update({
    where: { id },
    data: { lastUsedAt: new Date() },
  });
}
