import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";

// Own file on purpose: vitest gives every test file fresh modules,
// so the limiter counters start at zero here
const app = createApp();

describe("authLimiter", () => {
  it("returns 429 on the 11th attempt, even when the first 10 were invalid", async () => {
    // Empty body: authLimiter counts the request, then validate refuses it
    for (let i = 1; i <= 10; i++) {
      const res = await request(app).post("/api/auth/login").send({});

      expect(res.status).toBe(400);
    }

    // The 11th is stopped by the limiter before validate runs
    const blocked = await request(app).post("/api/auth/login").send({});

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: {
        status: 429,
        message: "Too many login or register attempts, please try again later",
      },
    });
  });
});
