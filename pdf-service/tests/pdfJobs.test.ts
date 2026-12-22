import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { processJob, type PdfJobInput } from "../src/business/pdfJobService";
import {
  createPdfJob,
  findPdfJobById,
  setPdfJobDone,
  setPdfJobFailed,
} from "../src/data/pdfJobRepository";
import { type PdfJob } from "../src/generated/prisma/client";
import { publishPdfEvent } from "../src/data/pdfEventPublisher";

// Replace the data layer with fakes: these tests never touch a real database
vi.mock("../src/data/pdfJobRepository", () => ({
  createPdfJob: vi.fn(),
  findPdfJobById: vi.fn(),
  setPdfJobDone: vi.fn(),
  setPdfJobFailed: vi.fn(),
}));

// No real RabbitMQ in the tests either
vi.mock("../src/data/pdfEventPublisher", () => ({
  publishPdfEvent: vi.fn(),
  connectPublisher: vi.fn(),
}));

// npm test does not load .env: a master key of our own, and no waiting time
const ADMIN_KEY = "test-admin-key";
process.env.ADMIN_API_KEY = ADMIN_KEY;
process.env.PDF_DELAY_MS = "0";

const app = createApp();

const JOB_ID = "3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b";

// A job as the repository returns it, right after creation
const pendingJob: PdfJob = {
  id: JOB_ID,
  type: "shoppingList",
  status: "pending",
  pdf: null,
  error: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  finishedAt: null,
};

// The same job when it is finished: "%PDF" written as bytes
const doneJob: PdfJob = {
  ...pendingJob,
  status: "done",
  pdf: new Uint8Array([37, 80, 68, 70]),
  finishedAt: new Date("2026-01-01T00:00:03.000Z"),
};

// A valid body for POST /jobs
const jobInput: PdfJobInput = {
  type: "shoppingList",
  recipes: [
    {
      title: "Pancakes",
      ingredients: [{ name: "sugar", quantity: 50, unit: "g" }],
    },
  ],
};

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("POST /jobs", () => {
  it("returns 401 without an X-API-Key header", async () => {
    const res = await request(app).post("/jobs").send(jobInput);

    expect(res.status).toBe(401);
    expect(createPdfJob).not.toHaveBeenCalled();
  });

  it("returns 202 with a Location header and starts the job", async () => {
    vi.mocked(createPdfJob).mockResolvedValue(pendingJob);

    const res = await request(app)
      .post("/jobs")
      .set("X-API-Key", ADMIN_KEY)
      .send(jobInput);

    expect(res.status).toBe(202);
    expect(res.headers.location).toBe(`/jobs/${JOB_ID}`);
    expect(res.body.job.status).toBe("pending");
    expect(createPdfJob).toHaveBeenCalledWith("shoppingList");

    // The PDF is made in the background, after the answer: wait until it is saved,
    // so it does not finish in the middle of another test
    await vi.waitFor(() => {
      expect(setPdfJobDone).toHaveBeenCalledTimes(1);
    });
  });

  it("returns 400 and creates nothing without recipes", async () => {
    const res = await request(app)
      .post("/jobs")
      .set("X-API-Key", ADMIN_KEY)
      .send({ type: "shoppingList", recipes: [] });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe("body.recipes");
    expect(createPdfJob).not.toHaveBeenCalled();
  });
});

describe("GET /jobs/:id", () => {
  it("returns 200 with the job and never sends the PDF bytes", async () => {
    vi.mocked(findPdfJobById).mockResolvedValue(doneJob);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}`)
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(200);
    // toEqual fails if there is an extra key, so this also checks that pdf is gone
    expect(res.body.job).toEqual({
      id: JOB_ID,
      type: "shoppingList",
      status: "done",
      error: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      finishedAt: "2026-01-01T00:00:03.000Z",
    });
  });

  it("returns 404 when the job does not exist", async () => {
    vi.mocked(findPdfJobById).mockResolvedValue(null);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}`)
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { status: 404, message: "PDF job not found" },
    });
  });

  it("returns 400 when the id is not a UUID", async () => {
    const res = await request(app).get("/jobs/abc").set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe("params.id");
    expect(findPdfJobById).not.toHaveBeenCalled();
  });
});

describe("GET /jobs/:id/pdf", () => {
  it("returns 409 while the job is pending", async () => {
    vi.mocked(findPdfJobById).mockResolvedValue(pendingJob);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}/pdf`)
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: { status: 409, message: "PDF is not ready yet" },
    });
  });

  it("returns 200 with the PDF file when the job is done", async () => {
    vi.mocked(findPdfJobById).mockResolvedValue(doneJob);

    const res = await request(app)
      .get(`/jobs/${JOB_ID}/pdf`)
      .set("X-API-Key", ADMIN_KEY);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"].includes("application/pdf")).toBe(true);
    expect(res.headers["content-disposition"]).toBe(
      `attachment; filename="shopping-list-${JOB_ID}.pdf"`,
    );
  });
});

// processJob called directly: no HTTP, no waiting for the background
describe("processJob", () => {
  it("saves the PDF and publishes pdf.generated", async () => {
    vi.mocked(setPdfJobDone).mockResolvedValue(undefined);

    await processJob(JOB_ID, jobInput);

    expect(setPdfJobDone).toHaveBeenCalledTimes(1);
    expect(setPdfJobFailed).not.toHaveBeenCalled();
    expect(publishPdfEvent).toHaveBeenCalledTimes(1);
    expect(publishPdfEvent).toHaveBeenCalledWith({
      event: "pdf.generated",
      jobId: JOB_ID,
    });
  });

  it("marks the job as failed and publishes pdf.failed when saving the PDF fails", async () => {
    vi.mocked(setPdfJobDone).mockRejectedValue(new Error("Database is down"));

    await processJob(JOB_ID, jobInput);

    expect(setPdfJobFailed).toHaveBeenCalledWith(JOB_ID, "Database is down");
    expect(publishPdfEvent).toHaveBeenCalledTimes(1);
    expect(publishPdfEvent).toHaveBeenCalledWith({
      event: "pdf.failed",
      jobId: JOB_ID,
    });
  });
});
