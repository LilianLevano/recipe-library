import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { compare, hash } from "bcryptjs";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { errorHandler } from "../../src/api/middlewares/errorHandler";
import { requireAuth } from "../../src/api/middlewares/requireAuth";
import { requireRole } from "../../src/api/middlewares/requireRole";
import { signToken, verifyToken } from "../../src/business/tokenService";
import {
  createUser,
  findUserByEmail,
  findUserById,
} from "../../src/data/userRepository";
import { Prisma, type User } from "../../src/generated/prisma/client";

// Replace the data layer with fakes: these tests never touch a real database
vi.mock("../../src/data/userRepository", () => ({
  findUserByEmail: vi.fn(),
  findUserById: vi.fn(),
  createUser: vi.fn(),
}));

// npm test does not load .env: the token functions get a secret of their own
const TEST_SECRET = "test-secret-only-for-vitest";
vi.stubEnv("JWT_SECRET", TEST_SECRET);

const app = createApp();
const PASSWORD = "secret123";

// What the API must return for ana: no passwordHash, dates as ISO strings
const PUBLIC_ANA = {
  id: 1,
  email: "ana@test.com",
  role: "user",
  createdAt: "2026-01-01T00:00:00.000Z",
};

// A fake database user; its hash is computed once in beforeAll
let ana: User;

beforeAll(async () => {
  ana = {
    id: 1,
    email: "ana@test.com",
    // Cost 4 instead of 10: same algorithm, much faster tests
    passwordHash: await hash(PASSWORD, 4),
    role: "user",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  };
});

beforeEach(() => {
  // Forget what previous tests told the mocks to return
  vi.resetAllMocks();
});

describe("POST /api/auth/register", () => {
  it("returns 201, hashes the password and never returns it", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(null);
    vi.mocked(createUser).mockResolvedValue(ana);

    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: " Ana@Test.com ", password: PASSWORD, role: "admin" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ user: PUBLIC_ANA });

    // What reached the database: normalized email, real bcrypt hash, no role
    const saved = vi.mocked(createUser).mock.calls[0][0];
    expect(saved.email).toBe("ana@test.com");
    expect(saved.passwordHash).not.toBe(PASSWORD);
    expect(await compare(PASSWORD, saved.passwordHash)).toBe(true);
    expect(saved).not.toHaveProperty("role");
  });

  it("returns 409 when the email is already used", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(ana);

    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: { status: 409, message: "Email already in use" },
    });
    expect(createUser).not.toHaveBeenCalled();
  });

  it("returns 409 when another request took the email in the meantime", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(null);
    vi.mocked(createUser).mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: PASSWORD });

    expect(res.status).toBe(409);
  });

  it("returns 400 for a password that is too short", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@test.com", password: "short" });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe("body.password");
    expect(findUserByEmail).not.toHaveBeenCalled();
  });
});

describe("POST /api/auth/login", () => {
  it("returns 200 with a token that contains only the user id and role", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(ana);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@test.com", password: PASSWORD });

    expect(res.status).toBe(200);
    expect(verifyToken(res.body.token)).toEqual({ userId: 1, role: "user" });
    expect(res.body.user).toEqual(PUBLIC_ANA);
  });

  it("returns the same 401 for a wrong password and an unknown email", async () => {
    vi.mocked(findUserByEmail).mockResolvedValueOnce(ana);
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@test.com", password: "wrong-password" });

    vi.mocked(findUserByEmail).mockResolvedValueOnce(null);
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@test.com", password: PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    // Identical bodies: the client cannot tell which emails have an account
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });
});

describe("GET /api/me", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/me");

    expect(res.status).toBe(401);
    expect(findUserById).not.toHaveBeenCalled();
  });

  it("returns 401 for a token signed with another secret", async () => {
    // What an attacker would try: give themselves the admin role
    const forged = jwt.sign({ userId: 1, role: "admin" }, "attacker-secret");

    const res = await request(app)
      .get("/api/me")
      .set("Authorization", `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });

  it("returns 401 for an expired token", async () => {
    const expired = jwt.sign(
      { userId: 1, role: "user", exp: Math.floor(Date.now() / 1000) - 60 },
      TEST_SECRET,
    );

    const res = await request(app)
      .get("/api/me")
      .set("Authorization", `Bearer ${expired}`);

    expect(res.status).toBe(401);
  });

  it("returns 200 and the current user with a valid token", async () => {
    vi.mocked(findUserById).mockResolvedValue(ana);
    const token = signToken({ userId: 1, role: "user" });

    const res = await request(app)
      .get("/api/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: PUBLIC_ANA });
    expect(findUserById).toHaveBeenCalledWith(1);
  });
});

describe("requireRole('admin')", () => {
  // The real app has no admin route yet: a tiny app is enough to test the chain
  const adminApp = express();
  adminApp.get(
    "/admin-only",
    requireAuth,
    requireRole("admin"),
    (_req, res) => {
      res.json({ ok: true });
    },
  );
  adminApp.use(errorHandler);

  it("returns 401 without a token (requireAuth runs first)", async () => {
    const res = await request(adminApp).get("/admin-only");

    expect(res.status).toBe(401);
  });

  it("returns 403 for a logged-in user without the admin role", async () => {
    const token = signToken({ userId: 1, role: "user" });

    const res = await request(adminApp)
      .get("/admin-only")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it("lets an admin through", async () => {
    const token = signToken({ userId: 2, role: "admin" });

    const res = await request(adminApp)
      .get("/admin-only")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
