import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { countPdfStats } from "../../src/data/pdfStatRepository";

// Replace the data layer with fakes: no database
vi.mock("../../src/data/pdfStatRepository", () => ({
  savePdfStat: vi.fn(),
  countPdfStats: vi.fn(),
}));

const app = createApp();

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("GET /api/stats", () => {
  it("returns 200 with both totals, without a token", async () => {
    // First call: generated, second call: failed
    vi.mocked(countPdfStats).mockResolvedValueOnce(3);
    vi.mocked(countPdfStats).mockResolvedValueOnce(1);

    const res = await request(app).get("/api/stats");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ stats: { generated: 3, failed: 1 } });
    expect(countPdfStats).toHaveBeenCalledWith("generated");
    expect(countPdfStats).toHaveBeenCalledWith("failed");
  });
});
