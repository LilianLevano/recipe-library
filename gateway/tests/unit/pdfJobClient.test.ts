import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  jobRequestContract,
  jobResponseContract,
} from "../../../contracts/pdfServiceContract";
import { HttpError } from "../../src/api/errors/HttpError";
import {
  fetchPdfFile,
  fetchPdfJob,
  sendCreatePdfJob,
  type PdfJob,
  type PdfRecipeInput,
} from "../../src/data/pdfJobClient";

// Replace the real fetch: these tests never use the network
vi.stubGlobal("fetch", vi.fn());

// npm test does not load .env
vi.stubEnv("PDF_SERVICE_URL", "http://pdf-service.test");
vi.stubEnv("PDF_SERVICE_API_KEY", "test-api-key");

const JOB_ID = "3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b";

const recipe: PdfRecipeInput = {
  title: "Pancakes",
  servings: 4,
  prepTimeMinutes: 20,
  instructions: "Mix and bake.",
  ingredients: [
    { name: "sugar", quantity: 50, unit: "g" },
    { name: "salt", quantity: null, unit: null },
  ],
};

const job: PdfJob = {
  id: JOB_ID,
  type: "recipe",
  status: "pending",
  error: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  finishedAt: null,
};

// A fake answer of the pdf-service, with a JSON body
function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("sendCreatePdfJob", () => {
  it("sends a body that follows the contract, with the API key", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(202, { job }));

    await sendCreatePdfJob("recipe", [recipe]);

    // What our code gave to fetch: fetch(url, options)
    const firstCall = vi.mocked(fetch).mock.calls[0];
    const url = firstCall[0];
    const options = firstCall[1];

    expect(url).toBe("http://pdf-service.test/jobs");
    expect(options?.method).toBe("POST");
    expect(options?.headers).toEqual({
      "X-API-Key": "test-api-key",
      "Content-Type": "application/json",
    });

    // parse throws an error when the format is wrong, so the test fails
    const sentBody = JSON.parse(String(options?.body));
    jobRequestContract.parse(sentBody);
  });

  it("returns the job from an answer that follows the contract", async () => {
    const answer = { job };
    // Our fake answer must look like a real one, or this test proves nothing
    jobResponseContract.parse(answer);
    vi.mocked(fetch).mockResolvedValue(jsonResponse(202, answer));

    const result = await sendCreatePdfJob("recipe", [recipe]);

    expect(result).toEqual(job);
  });
});

describe("fetchPdfJob", () => {
  it("throws a 504 when the pdf-service is too slow", async () => {
    // The same error as AbortSignal.timeout(), without waiting 5 seconds
    vi.mocked(fetch).mockRejectedValue(
      new DOMException("Timed out", "TimeoutError"),
    );

    await expect(fetchPdfJob(JOB_ID)).rejects.toEqual(
      new HttpError(504, "PDF service took too long to answer"),
    );
  });

  it("throws a 502 when the pdf-service cannot be reached", async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError("fetch failed"));

    await expect(fetchPdfJob(JOB_ID)).rejects.toEqual(
      new HttpError(502, "PDF service unavailable"),
    );
  });

  it("throws a 502 when the pdf-service refuses our key", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(401, {
        error: { status: 401, message: "API key required" },
      }),
    );

    await expect(fetchPdfJob(JOB_ID)).rejects.toEqual(
      new HttpError(502, "PDF service unavailable"),
    );
  });
});

describe("fetchPdfFile", () => {
  it("throws a 409 with the message of the pdf-service", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(409, {
        error: { status: 409, message: "PDF is not ready yet" },
      }),
    );

    await expect(fetchPdfFile(JOB_ID)).rejects.toEqual(
      new HttpError(409, "PDF is not ready yet"),
    );
  });

  it("returns the bytes of the PDF in a Buffer", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response("%PDF", { status: 200 }));

    const pdf = await fetchPdfFile(JOB_ID);

    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.toString()).toBe("%PDF");
  });
});
