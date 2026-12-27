import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";

const app = createApp();

describe("GET /api-docs", () => {
  it("shows the Swagger page without a token", async () => {
    const res = await request(app).get("/api-docs/");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
  });

  it("contains the routes of the three services", async () => {
    // The Swagger page loads its data from this file
    const res = await request(app).get("/api-docs/swagger-ui-init.js");

    expect(res.status).toBe(200);
    expect(res.text).toContain('"/api/recipes"'); // gateway
    expect(res.text).toContain('"/recipes"'); // recipe-service
    expect(res.text).toContain('"/jobs"'); // pdf-service
  });
});
