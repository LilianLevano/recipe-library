import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  errorResponseContract,
  jobRequestContract,
  jobResponseContract,
} from "../../../contracts/pdfServiceContract";
import { createApp } from "../../src/app";
import { findApiKeyByHash } from "../../src/data/apiKeyRepository";
import {
  createPdfJob,
  findPdfJobById,
  setPdfJobDone,
} from "../../src/data/pdfJobRepository";
import { type PdfJob } from "../../src/generated/prisma/client";

// Contract test: checks the FORMAT of the answers, not the logic.
// The app is real, only the database and RabbitMQ are fakes
vi.mock("../../src/data/pdfJobRepository", () => ({
  createPdfJob: vi.fn(),
  findPdfJobById: vi.fn(),
  setPdfJobDone: vi.fn(),
  setPdfJobFailed: vi.fn(),
}));

vi.mock("../../src/data/pdfEventPublisher", () => ({
  publishPdfEvent: vi.fn(),
  connectPublisher: vi.fn(),
}));

vi.mock("../../src/data/apiKeyRepository", () => ({
  createApiKey: vi.fn(),
  findAllApiKeys: vi.fn(),
  findApiKeyById: vi.fn(),
  findApiKeyByHash: vi.fn(),
  setApiKeyLastUsed: vi.fn(),
  setApiKeyRevoked: vi.fn(),
}));

const ADMIN_KEY = "test-admin-key";
process.env.ADMIN_API_KEY = ADMIN_KEY;
process.env.PDF_DELAY_MS = "0";

const app = createApp();

const JOB_ID = "3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b";

const pendingJob: PdfJob = {
  id: JOB_ID,
  type: "recipe",
  status: "pending",
  pdf: null,
  error: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  finishedAt: null,
};

// "%PDF" written as bytes
const doneJob: PdfJob = {
  ...pendingJob,
  status: "done",
  pdf: new Uint8Array([37, 80, 68, 70]),
  finishedAt: new Date("2026-01-01T00:00:03.000Z"),
};

// A body like the gateway sends it
const jobBody = {
  type: "recipe",
  recipes: [
    {
      title: "Pancakes",
      servings: 4,
      prepTimeMinutes: 20,
      instructions: "Mix and bake.",
      ingredients: [
        { name: "sugar", quantity: 50, unit: "g" },
        { name: "salt", quantity: null, unit: null },
      ],
    },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("contract: jobs", () => {
  it("POST /jobs accepts a body from the contract and answers 202 with a job", async () => {
    vi.mocked(createPdfJob).mockResolvedValue(pendingJob);

    // First: our example body really follows the contract
    jobRequestContract.parse(jobBody);

    const res = await request(app)
      .post("/jobs")
      .set("X-API-Key", ADMIN_KEY)
      .send(jobBody);

    expect(res.status).toBe(202);
    // parse throws an error when the format is wrong, so the test fails
    jobResponseContract.parse(res.body);

    // Wait for the background work, so it does not finish in another test
    await vi.waitFor(() => {
      expect(setPdfJobDone).toHaveBeenCalledTimes(1);
    });
  });

  it("GET /jobs/:id answers 200 with a job", async () => {
    vi.mocked(findPdfJobById).mockResolvedValue(doneJob);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}`)
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(200);
    jobResponseContract.parse(res.body);
  });

  it("GET /jobs/:id/pdf answers 200 with a PDF file", async () => {
    vi.mocked(findPdfJobById).mockResolvedValue(doneJob);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}/pdf`)
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("application/pdf");
    // Every PDF file starts with these 4 characters
    expect(res.body.toString().startsWith("%PDF")).toBe(true);
  });
});

describe("contract: errors", () => {
  it("400 when the body is not valid", async () => {
    const res = await request(app)
      .post("/jobs")
      .set("X-API-Key", ADMIN_KEY)
      .send({ type: "recipe", recipes: [] });

    expect(res.status).toBe(400);
    errorResponseContract.parse(res.body);
  });

  it("401 without a key", async () => {
    const res = await request(app).get(`/jobs/${JOB_ID}`);

    expect(res.status).toBe(401);
    errorResponseContract.parse(res.body);
  });

  it("403 with a wrong key", async () => {
    // null = this key is not in the database
    vi.mocked(findApiKeyByHash).mockResolvedValue(null);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}`)
      .set("X-API-Key", "wrong-key");

    expect(res.status).toBe(403);
    errorResponseContract.parse(res.body);
  });

  it("404 when the job does not exist", async () => {
    vi.mocked(findPdfJobById).mockResolvedValue(null);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}`)
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(404);
    errorResponseContract.parse(res.body);
  });

  it("409 when the PDF is not ready yet", async () => {
    vi.mocked(findPdfJobById).mockResolvedValue(pendingJob);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}/pdf`)
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(409);
    errorResponseContract.parse(res.body);
  });
});
