import request from "supertest";
import { describe, it, expect, vi } from "vitest";
import { createApp } from "../../src/app";
import { pingDatabase } from "../../src/data/healthRepository";

// Replace the data layer with a fake: these tests never touch a real database
vi.mock("../../src/data/healthRepository", () => ({
  pingDatabase: vi.fn(),
}));

const app = createApp();

describe("error handling", () => {
  it("returns a 404 JSON error for an unknown /api route", async () => {
    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body).toEqual({
      error: {
        status: 404,
        message: "Route not found: GET /api/does-not-exist",
      },
    });
  });

  it("returns a 400 JSON error for an invalid JSON body", async () => {
    const res = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{bad");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: { status: 400, message: "Invalid JSON body" },
    });
  });
});

describe("GET /api/health", () => {
  it("returns 200 and database up when the database answers", async () => {
    vi.mocked(pingDatabase).mockResolvedValue(undefined);

    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "up" });
  });

  it("returns 503 and database down when the database is unreachable", async () => {
    vi.mocked(pingDatabase).mockRejectedValue(new Error("connection refused"));

    const res = await request(app).get("/api/health");

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: "ok", database: "down" });
  });
});
