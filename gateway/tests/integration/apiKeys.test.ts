import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { HttpError } from "../../src/api/errors/HttpError";
import { signToken } from "../../src/business/tokenService";
import {
  fetchApiKeys,
  sendCreateApiKey,
  sendRevokeApiKey,
  type ApiKeyInfo,
  type NewApiKey,
} from "../../src/data/pdfClient";

// Replace the pdf-service client with fakes: these tests never call the real pdf-service
vi.mock("../../src/data/pdfClient", () => ({
  fetchApiKeys: vi.fn(),
  sendCreateApiKey: vi.fn(),
  sendRevokeApiKey: vi.fn(),
}));

// npm test does not load .env: the token functions get a secret of their own
vi.stubEnv("JWT_SECRET", "test-secret-only-for-vitest");

const app = createApp();

const API_KEYS_URL = "/api/admin/api-keys";

// Logged in as an admin
function adminToken() {
  return signToken({ userId: 1, role: "admin" });
}

// Logged in as a normal user
function userToken() {
  return signToken({ userId: 2, role: "user" });
}

// A key as the pdf-service sends it (dates are text in JSON)
const keyInfo: ApiKeyInfo = {
  id: 3,
  name: "gateway-test",
  prefix: "pdf_3f9a1c2e",
  createdAt: "2026-01-01T00:00:00.000Z",
  lastUsedAt: null,
  revokedAt: null,
};

// The same key right after creation: with the raw key
const newKey: NewApiKey = {
  ...keyInfo,
  key: "pdf_3f9a1c2e-raw-key-for-tests",
};

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("GET /api/admin/api-keys", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get(API_KEYS_URL);

    expect(res.status).toBe(401);
    expect(fetchApiKeys).not.toHaveBeenCalled();
  });

  it("returns 403 for a logged-in user without the admin role", async () => {
    const res = await request(app)
      .get(API_KEYS_URL)
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(403);
    expect(fetchApiKeys).not.toHaveBeenCalled();
  });

  it("returns 200 with the list for an admin", async () => {
    vi.mocked(fetchApiKeys).mockResolvedValue([keyInfo]);

    const res = await request(app)
      .get(API_KEYS_URL)
      .set("Authorization", `Bearer ${adminToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ apiKeys: [keyInfo] });
  });

  it("returns 502 when the pdf-service cannot be reached", async () => {
    vi.mocked(fetchApiKeys).mockRejectedValue(
      new HttpError(502, "PDF service unavailable"),
    );

    const res = await request(app)
      .get(API_KEYS_URL)
      .set("Authorization", `Bearer ${adminToken()}`);

    expect(res.status).toBe(502);
    expect(res.body).toEqual({
      error: { status: 502, message: "PDF service unavailable" },
    });
  });
});

describe("POST /api/admin/api-keys", () => {
  it("returns 201 with the new key and sends the trimmed name", async () => {
    vi.mocked(sendCreateApiKey).mockResolvedValue(newKey);

    const res = await request(app)
      .post(API_KEYS_URL)
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "  gateway-test  " });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ apiKey: newKey });
    // validate() trimmed the name before it reached the client
    expect(sendCreateApiKey).toHaveBeenCalledWith("gateway-test");
  });

  it("returns 400 and calls nothing without a name", async () => {
    const res = await request(app)
      .post(API_KEYS_URL)
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe("body.name");
    expect(sendCreateApiKey).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/admin/api-keys/:id", () => {
  it("returns 204 and sends the id as a number", async () => {
    vi.mocked(sendRevokeApiKey).mockResolvedValue(undefined);

    const res = await request(app)
      .delete(`${API_KEYS_URL}/3`)
      .set("Authorization", `Bearer ${adminToken()}`);

    expect(res.status).toBe(204);
    expect(sendRevokeApiKey).toHaveBeenCalledWith(3);
  });

  it("returns 404 when the pdf-service does not know the key", async () => {
    vi.mocked(sendRevokeApiKey).mockRejectedValue(
      new HttpError(404, "API key not found"),
    );

    const res = await request(app)
      .delete(`${API_KEYS_URL}/99`)
      .set("Authorization", `Bearer ${adminToken()}`);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { status: 404, message: "API key not found" },
    });
  });
});
