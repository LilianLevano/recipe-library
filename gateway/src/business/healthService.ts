import { pingDatabase } from "../data/healthRepository";

export type HealthReport = {
  status: "ok";
  database: "up" | "down";
};

// Decides how healthy the gateway is, without knowing anything about HTTP
export async function getHealth(): Promise<HealthReport> {
  try {
    await pingDatabase();
    return { status: "ok", database: "up" };
  } catch {
    return { status: "ok", database: "down" };
  }
}
