import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { hashKey } from "../src/business/apiKeyService";
import {
  createApiKey,
  findAllApiKeys,
  findApiKeyByHash,
  findApiKeyById,
  setApiKeyLastUsed,
  setApiKeyRevoked,
} from "../src/data/apiKeyRepository";
import { type ApiKey } from "../src/generated/prisma/client";

// Replace the data layer with fakes: these tests never touch a real database
vi.mock("../src/data/apiKeyRepository", () => ({
  createApiKey: vi.fn(),
  findAllApiKeys: vi.fn(),
  findApiKeyById: vi.fn(),
  findApiKeyByHash: vi.fn(),
  setApiKeyRevoked: vi.fn(),
  setApiKeyLastUsed: vi.fn(),
}));

// npm test does not load .env: the tests get a master key of their own.
// getAdminApiKey() reads it at each request, so setting it here is enough
const ADMIN_KEY = "test-admin-key";
process.env.ADMIN_API_KEY = ADMIN_KEY;

const app = createApp();

// A key as the repository returns it: with its keyHash
const activeKey: ApiKey = {
  id: 1,
  name: "postman-test",
  prefix: "pdf_3f9a1c2e",
  keyHash: "fake-hash-of-the-key",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  lastUsedAt: null,
  revokedAt: null,
};

// The same key, but revoked
const revokedKey: ApiKey = {
  ...activeKey,
  revokedAt: new Date("2026-02-01T00:00:00.000Z"),
};

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("GET /keys", () => {
  it("returns 401 without an X-API-Key header", async () => {
    const res = await request(app).get("/keys");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { status: 401, message: "API key required" },
    });
    expect(findAllApiKeys).not.toHaveBeenCalled();
  });

  it("returns 403 with a key that is not the master key", async () => {
    const res = await request(app).get("/keys").set("X-API-Key", "wrong-key");

    expect(res.status).toBe(403);
    expect(findAllApiKeys).not.toHaveBeenCalled();
  });

  it("returns 200 with the master key and never sends keyHash", async () => {
    vi.mocked(findAllApiKeys).mockResolvedValue([activeKey]);

    const res = await request(app).get("/keys").set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(200);
    // toEqual fails if there is an extra key, so this also checks that keyHash is gone
    expect(res.body.apiKeys).toEqual([
      {
        id: 1,
        name: "postman-test",
        prefix: "pdf_3f9a1c2e",
        createdAt: "2026-01-01T00:00:00.000Z",
        lastUsedAt: null,
        revokedAt: null,
      },
    ]);
  });
});

describe("POST /keys", () => {
  it("returns 201 with the raw key once, and saves only its hash", async () => {
    vi.mocked(createApiKey).mockResolvedValue(activeKey);

    const res = await request(app)
      .post("/keys")
      .set("X-API-Key", ADMIN_KEY)
      .send({ name: "postman-test" });

    expect(res.status).toBe(201);

    const key = res.body.apiKey.key;
    expect(key.startsWith("pdf_")).toBe(true);
    // "pdf_" + 24 random bytes written as 48 hex characters
    expect(key.length).toBe(52);
    // The database receives the hash and the prefix, never the raw key
    expect(createApiKey).toHaveBeenCalledWith({
      name: "postman-test",
      prefix: key.slice(0, 12),
      keyHash: hashKey(key),
    });
  });

  it("returns 400 and saves nothing without a name", async () => {
    const res = await request(app)
      .post("/keys")
      .set("X-API-Key", ADMIN_KEY)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe("body.name");
    expect(createApiKey).not.toHaveBeenCalled();
  });
});

describe("DELETE /keys/:id", () => {
  it("returns 204 and fills revokedAt", async () => {
    vi.mocked(findApiKeyById).mockResolvedValue(activeKey);
    vi.mocked(setApiKeyRevoked).mockResolvedValue(undefined);

    const res = await request(app)
      .delete("/keys/1")
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(204);
    expect(setApiKeyRevoked).toHaveBeenCalledWith(1);
  });

  it("returns 204 and changes nothing when the key is already revoked", async () => {
    vi.mocked(findApiKeyById).mockResolvedValue(revokedKey);

    const res = await request(app)
      .delete("/keys/1")
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(204);
    // The first revocation date is kept
    expect(setApiKeyRevoked).not.toHaveBeenCalled();
  });

  it("returns 404 when the key does not exist", async () => {
    vi.mocked(findApiKeyById).mockResolvedValue(null);

    const res = await request(app)
      .delete("/keys/99")
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { status: 404, message: "API key not found" },
    });
    expect(setApiKeyRevoked).not.toHaveBeenCalled();
  });
});

describe("GET /ping", () => {
  it("returns 200 with a valid key from the database and updates lastUsedAt", async () => {
    vi.mocked(findApiKeyByHash).mockResolvedValue(activeKey);
    vi.mocked(setApiKeyLastUsed).mockResolvedValue(undefined);

    const res = await request(app)
      .get("/ping")
      .set("X-API-Key", "pdf_valid-test-key");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
    // The key is looked up by its hash, not by its raw value
    expect(findApiKeyByHash).toHaveBeenCalledWith(
      hashKey("pdf_valid-test-key"),
    );
    expect(setApiKeyLastUsed).toHaveBeenCalledWith(1);
  });

  it("returns 403 with a revoked key", async () => {
    vi.mocked(findApiKeyByHash).mockResolvedValue(revokedKey);

    const res = await request(app)
      .get("/ping")
      .set("X-API-Key", "pdf_revoked-test-key");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: { status: 403, message: "Invalid or revoked API key" },
    });
    expect(setApiKeyLastUsed).not.toHaveBeenCalled();
  });

  it("returns 200 with the master key without looking in the database", async () => {
    const res = await request(app).get("/ping").set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(200);
    expect(findApiKeyByHash).not.toHaveBeenCalled();
  });
});

// A real unit test: hashKey does not use the database, so nothing is mocked here
describe("hashKey", () => {
  it("always gives the same result for the same key", () => {
    expect(hashKey("pdf_abc")).toBe(hashKey("pdf_abc"));
  });

  it("gives a result that is different from the key", () => {
    expect(hashKey("pdf_abc")).not.toBe("pdf_abc");
    expect(hashKey("pdf_abc")).not.toBe(hashKey("pdf_abd"));
  });

  it("is SHA-256 written in hex", () => {
    // Official SHA-256 test value for the text "abc"
    expect(hashKey("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});
