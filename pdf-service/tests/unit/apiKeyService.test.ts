import { describe, expect, it, vi } from "vitest";
import { hashKey } from "../../src/business/apiKeyService";

// apiKeyService imports the repository: replace it, so no database is needed
vi.mock("../../src/data/apiKeyRepository", () => ({
  createApiKey: vi.fn(),
  findAllApiKeys: vi.fn(),
  findApiKeyById: vi.fn(),
  findApiKeyByHash: vi.fn(),
  setApiKeyRevoked: vi.fn(),
  setApiKeyLastUsed: vi.fn(),
}));

// hashKey itself never calls the repository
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
