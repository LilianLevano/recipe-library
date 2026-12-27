import { beforeEach, describe, expect, it, vi } from "vitest";
import { processJob, type PdfJobInput } from "../../src/business/pdfJobService";
import { publishPdfEvent } from "../../src/data/pdfEventPublisher";
import { setPdfJobDone, setPdfJobFailed } from "../../src/data/pdfJobRepository";

// Replace the data layer with fakes: these tests never touch a real database
vi.mock("../../src/data/pdfJobRepository", () => ({
  createPdfJob: vi.fn(),
  findPdfJobById: vi.fn(),
  setPdfJobDone: vi.fn(),
  setPdfJobFailed: vi.fn(),
}));

// No real RabbitMQ in the tests either
vi.mock("../../src/data/pdfEventPublisher", () => ({
  publishPdfEvent: vi.fn(),
  connectPublisher: vi.fn(),
}));

// npm test does not load .env: no waiting time in the tests
process.env.PDF_DELAY_MS = "0";

const JOB_ID = "3f9a1c2e-8b4d-4e1f-9a2b-7c6d5e4f3a2b";

// What processJob needs to make the PDF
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
