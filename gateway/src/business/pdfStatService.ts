import { z } from "zod";
import { countPdfStats, savePdfStat } from "../data/pdfStatRepository";

// Must match the message that the pdf-service publishes
const pdfEventSchema = z.object({
  event: z.enum(["pdf.generated", "pdf.failed"]),
  jobId: z.uuid(),
});

// What GET /api/stats sends back
export type PdfStats = {
  generated: number;
  failed: number;
};

// Called for every message in the queue. Throws when the message is not valid
export async function handlePdfEvent(text: string): Promise<void> {
  const data = JSON.parse(text);

  const pdfEvent = pdfEventSchema.parse(data);

  if (pdfEvent.event === "pdf.generated") {
    await savePdfStat(pdfEvent.jobId, "generated");
  } else {
    await savePdfStat(pdfEvent.jobId, "failed");
  }
}

// GET /api/stats
export async function getPdfStats(): Promise<PdfStats> {
  const generated = await countPdfStats("generated");

  const failed = await countPdfStats("failed");

  return { generated, failed };
}
