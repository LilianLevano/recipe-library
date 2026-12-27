import type { Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { requireRole } from "../../src/api/middlewares/requireRole";

// requireRole never uses res: an empty object is enough
const res = {} as Response;

describe("requireRole (unit)", () => {
  it("lets an admin trhough", () => {
    const req = { user: { userId: 2, role: "admin" } } as Request;
    const next = vi.fn();

    const checkAdmin = requireRole("admin");
    checkAdmin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    // next() without an error: the request goes on
    expect(next).toHaveBeenCalledWith();
  });

  it("gives a 403 error to a user who is not an admin", () => {
    const req = { user: { userId: 1, role: "user" } } as Request;
    const next = vi.fn();

    const checkAdmin = requireRole("admin");
    checkAdmin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    // The first argument of the first call to next
    const error = next.mock.calls[0][0];
    expect(error.status).toBe(403);
    expect(error.message).toBe("Insufficient permissions");
  });

  it("gives a 401 error when nobody is logged in", () => {
    const req = {} as Request;
    const next = vi.fn();

    const checkAdmin = requireRole("admin");
    checkAdmin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);

    const error = next.mock.calls[0][0];
    expect(error.status).toBe(401);
    expect(error.message).toBe("Authentication required");
  });
});
