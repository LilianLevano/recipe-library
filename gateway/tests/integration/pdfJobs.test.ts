import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { signToken } from "../../src/business/tokenService";
import {
  fetchPdfFile,
  fetchPdfJob,
  sendCreatePdfJob,
  type PdfJob,
} from "../../src/data/pdfJobClient";
import { fetchRecipe, type Recipe } from "../../src/data/recipeClient";

// Replace both clients with fakes: no pdf-service, no recipe-service
vi.mock("../../src/data/pdfJobClient", () => ({
  sendCreatePdfJob: vi.fn(),
  fetchPdfJob: vi.fn(),
  fetchPdfFile: vi.fn(),
}));

vi.mock("../../src/data/recipeClient", () => ({
  recipeExists: vi.fn(),
  fetchRecipe: vi.fn(),
}));

// npm test does not load .env: the token functions get a secret of their own
vi.stubEnv("JWT_SECRET", "test-secret-only-for-vitest");

const app = createApp();

const PDF_JOBS_URL = "/api/pdf/jobs";
const JOB_ID = "3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b";

// Logged in as a normal user
function userToken() {
  return signToken({ userId: 1, role: "user" });
}

// A recipe as the recipe-service sends it
const recipe: Recipe = {
  id: 1,
  title: "Pancakes",
  description: "Sunday breakfast",
  instructions: "Mix and bake.",
  prepTimeMinutes: 20,
  servings: 4,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ingredients: [{ id: 10, name: "sugar", quantity: 50, unit: "g" }],
};

// A job as the pdf-service sends it: with a technical error message
const failedJob: PdfJob = {
  id: JOB_ID,
  type: "recipe",
  status: "failed",
  error: "Database is down",
  createdAt: "2026-01-01T00:00:00.000Z",
  finishedAt: "2026-01-01T00:00:03.000Z",
};

const pendingJob: PdfJob = {
  id: JOB_ID,
  type: "recipe",
  status: "pending",
  error: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  finishedAt: null,
};

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

// pdfLimiter allows 5 POSTs with a token in this whole file:
// 3 are used here, the 429 test at the bottom comes last
describe("POST /api/pdf/jobs", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app)
      .post(PDF_JOBS_URL)
      .send({ type: "recipe", recipeIds: [1] });

    expect(res.status).toBe(401);
    expect(sendCreatePdfJob).not.toHaveBeenCalled();
  });

  it("returns 202 with a Location header and a job without error", async () => {
    vi.mocked(fetchRecipe).mockResolvedValue(recipe);
    vi.mocked(sendCreatePdfJob).mockResolvedValue(pendingJob);

    const res = await request(app)
      .post(PDF_JOBS_URL)
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ type: "recipe", recipeIds: [1] });

    expect(res.status).toBe(202);
    expect(res.headers.location).toBe(`${PDF_JOBS_URL}/${JOB_ID}`);
    // toEqual fails if there is an extra key, so this also checks that error is gone
    expect(res.body).toEqual({
      job: {
        id: JOB_ID,
        type: "recipe",
        status: "pending",
        createdAt: "2026-01-01T00:00:00.000Z",
        finishedAt: null,
      },
    });
    // Only what the PDF needs: no ids, no dates, no description
    expect(sendCreatePdfJob).toHaveBeenCalledWith("recipe", [
      {
        title: "Pancakes",
        servings: 4,
        prepTimeMinutes: 20,
        instructions: "Mix and bake.",
        ingredients: [{ name: "sugar", quantity: 50, unit: "g" }],
      },
    ]);
  });

  it("returns 404 and creates no job when a recipe does not exist", async () => {
    vi.mocked(fetchRecipe).mockResolvedValue(null);

    const res = await request(app)
      .post(PDF_JOBS_URL)
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ type: "recipe", recipeIds: [99] });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { status: 404, message: "Recipe 99 not found" },
    });
    expect(sendCreatePdfJob).not.toHaveBeenCalled();
  });

  it("returns 400 without recipe ids", async () => {
    const res = await request(app)
      .post(PDF_JOBS_URL)
      .set("Authorization", `Bearer ${userToken()}`)
      .send({ type: "recipe", recipeIds: [] });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe("body.recipeIds");
    expect(fetchRecipe).not.toHaveBeenCalled();
  });
});

describe("GET /api/pdf/jobs/:id", () => {
  it("returns 200 with the job and hides the technical error", async () => {
    vi.mocked(fetchPdfJob).mockResolvedValue(failedJob);

    const res = await request(app)
      .get(`${PDF_JOBS_URL}/${JOB_ID}`)
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      job: {
        id: JOB_ID,
        type: "recipe",
        status: "failed",
        createdAt: "2026-01-01T00:00:00.000Z",
        finishedAt: "2026-01-01T00:00:03.000Z",
      },
    });
  });
});

describe("GET /api/pdf/jobs/:id/pdf", () => {
  it("returns 200 with the PDF file", async () => {
    vi.mocked(fetchPdfFile).mockResolvedValue(Buffer.from("%PDF"));

    const res = await request(app)
      .get(`${PDF_JOBS_URL}/${JOB_ID}/pdf`)
      .set("Authorization", `Bearer ${userToken()}`);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("application/pdf");
    expect(res.headers["content-disposition"]).toBe(
      `attachment; filename="recipe-library-${JOB_ID}.pdf"`,
    );
    expect(res.body.toString()).toBe("%PDF");
  });
});

// Keep this one last: after it, every POST with a token in this file gets a 429
describe("pdfLimiter", () => {
  it("returns 429 after more than 5 POSTs", async () => {
    // Use up the limit: pdfLimiter also counts requests with an invalid body
    for (let i = 1; i <= 5; i++) {
      await request(app)
        .post(PDF_JOBS_URL)
        .set("Authorization", `Bearer ${userToken()}`)
        .send({});
    }

    const blocked = await request(app)
      .post(PDF_JOBS_URL)
      .set("Authorization", `Bearer ${userToken()}`)
      .send({});

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: {
        status: 429,
        message: "Too many PDF requests, please try again later",
      },
    });
  });
});
