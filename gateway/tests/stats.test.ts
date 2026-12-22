import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { handlePdfEvent } from "../src/business/pdfStatService";
import { countPdfStats, savePdfStat } from "../src/data/pdfStatRepository";

// Replace the data layer with fakes: no database
vi.mock("../src/data/pdfStatRepository", () => ({
  savePdfStat: vi.fn(),
  countPdfStats: vi.fn(),
}));

const app = createApp();

const JOB_ID = "3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b";

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

// Called directly with the text of a message: no RabbitMQ needed
describe("handlePdfEvent", () => {
  it("saves a pdf.generated event as generated", async () => {
    const text = JSON.stringify({ event: "pdf.generated", jobId: JOB_ID });

    await handlePdfEvent(text);

    expect(savePdfStat).toHaveBeenCalledTimes(1);
    expect(savePdfStat).toHaveBeenCalledWith(JOB_ID, "generated");
  });

  it("saves a pdf.failed event as failed", async () => {
    const text = JSON.stringify({ event: "pdf.failed", jobId: JOB_ID });

    await handlePdfEvent(text);

    expect(savePdfStat).toHaveBeenCalledTimes(1);
    expect(savePdfStat).toHaveBeenCalledWith(JOB_ID, "failed");
  });

  it("throws and saves nothing for an unknown event", async () => {
    const text = JSON.stringify({ event: "pdf.deleted", jobId: JOB_ID });

    await expect(handlePdfEvent(text)).rejects.toThrow();
    expect(savePdfStat).not.toHaveBeenCalled();
  });

  it("throws and saves nothing when jobId is not a UUID", async () => {
    const text = JSON.stringify({ event: "pdf.generated", jobId: "abc" });

    await expect(handlePdfEvent(text)).rejects.toThrow();
    expect(savePdfStat).not.toHaveBeenCalled();
  });

  it("throws and saves nothing when the text is not JSON", async () => {
    await expect(handlePdfEvent("hello")).rejects.toThrow();
    expect(savePdfStat).not.toHaveBeenCalled();
  });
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
