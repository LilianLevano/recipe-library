import { type PdfStatus } from "../generated/prisma/client";
import { prisma } from "./prisma";

//upsert: RabbitMQ can deliver the same message twice, a job counts only once
export async function savePdfStat(
  jobId: string,
  status: PdfStatus,
): Promise<void> {
  await prisma.pdfStat.upsert({
    where: { jobId },
    create: { jobId: jobId, status: status },
    update: { status: status },
  });
}

export async function countPdfStats(status: PdfStatus): Promise<number> {
  return await prisma.pdfStat.count({ where: { status: status } });
}
