import { compare, hash } from "bcryptjs";
import { Prisma, type User } from "../generated/prisma/client";
import { HttpError } from "../api/errors/HttpError";
import {
  createUser,
  findUserByEmail,
  findUserById,
} from "../data/userRepository";
import { signToken } from "./tokenService";

// Same cost as the admin seed: each +1 doubles the times needed to hash (and to brute force)
const BCRYPT_ROUNDS = 10;

// Same message fro "unknown email" and "wrong password"
const INVALID_CREDENTIALS = "Invalid email or password";

// Used twice: by the quick check and by the database safety net
const EMAIL_TAKEN = "Email already in use";

// What register and login receive (already validated by zod in the API layer)
export type Credentials = {
  email: string;
  password: string;
};

// The only user fields that may ever leave the server
export type PublicUser = Pick<User, "id" | "email" | "role" | "createdAt">;

export type LoginResult = {
  token: string;
  user: PublicUser;
};

// Turns a database user into a safe object for responses
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function register({
  email,
  password,
}: Credentials): Promise<PublicUser> {
  // Fast, friendly check (the @unique constraint in the DB is the final guarantee)
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new HttpError(409, EMAIL_TAKEN);
  }

  // Never store the plain password: bcrypt adds a random salt and hashed it
  const passwordHash = await hash(password, BCRYPT_ROUNDS);

  try {
    // No role here: the DB gives every new account the default role "user"
    const user = await createUser({ email, passwordHash });
    return toPublicUser(user);
  } catch (error) {
    // P2002 = unique constraint failed: another request registered this email
    // between our check above and this insert
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new HttpError(409, EMAIL_TAKEN);
    }
    // Anything else is unexpected: let the errorHandler turn it into a 500
    throw error;
  }
}

export async function login({
  email,
  password,
}: Credentials): Promise<LoginResult> {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new HttpError(401, INVALID_CREDENTIALS);
  }

  //compare() re-hashes the given password with the salt stored in passwordHash
  const passwordMatches = await compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new HttpError(401, INVALID_CREDENTIALS);
  }

  // Only what requireAuth / requireRole need: who the user is and what they may do
  const token = signToken({ userId: user.id, role: user.role });

  return { token, user: toPublicUser(user) };
}

// For GET /api/me: the token says who the user was when it was signed,
// the database says whether that account still exists (and gives fresh data)
export async function getCurrentUser(userId: number): Promise<PublicUser> {
  const user = await findUserById(userId);
  if (!user) {
    // Valid token, but the account was deleted since: the client must log in again
    throw new HttpError(401, "User no longer exists");
  }

  return toPublicUser(user);
}
