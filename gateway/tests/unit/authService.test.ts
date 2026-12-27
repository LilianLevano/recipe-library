import { hash } from "bcryptjs";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { login, toPublicUser } from "../../src/business/authService";
import { verifyToken } from "../../src/business/tokenService";
import {
  createUser,
  findUserByEmail,
  findUserById,
} from "../../src/data/userRepository";
import type { User } from "../../src/generated/prisma/client";

vi.mock("../../src/data/userRepository", () => ({
  findUserByEmail: vi.fn(),
  findUserById: vi.fn(),
  createUser: vi.fn(),
}));

vi.stubEnv("JWT_SECRET", "test-secret-only-for-vitest");

const PASSWORD = "secret123";

let ana: User;

beforeAll(async () => {
  ana = {
    id: 1,
    email: "ana@gmail.com",
    passwordHash: await hash(PASSWORD, 4), // 4 instead of usual 10 for faster test
    role: "user",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  };
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe("toPublicUser (unit)", () => {
  it("keeps only id, email, role and createdAt", () => {
    const publicUser = toPublicUser(ana);

    expect(publicUser).toEqual({
      id: 1,
      email: "ana@gmail.com",
      role: "user",
      createdAt: ana.createdAt,
    });
    expect(publicUser).not.toHaveProperty("passwordHash");
  });
});

describe("login (unit)", () => {
  it("throws when the email is unknown", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(null);

    await expect(
      login({ email: "nobody@test.com", password: PASSWORD }),
    ).rejects.toThrow("Invalid email or password");
  });

  it("throws when the password is wrong", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(ana);

    await expect(
      login({ email: ana.email, password: "wrong" }),
    ).rejects.toThrow("Invalid email or password");
  });

  it("returns a token and a safe user when the password is correct", async () => {
    vi.mocked(findUserByEmail).mockResolvedValue(ana);

    const result = await login({ email: "ana@test.com", password: PASSWORD });

    expect(verifyToken(result.token)).toEqual({ userId: 1, role: "user" });
    expect(result.user).not.toHaveProperty("passwordHash");
  });
});
