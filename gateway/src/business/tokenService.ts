import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { z } from "zod";
import { getJwtConfig } from "../config";
import { Role } from "../generated/prisma/enums";

// What goes insinde the token: just enough to know who the user is and what they may do
// Never sensitive data: a JWT is signed, not encrypted
const tokenPayloadSchema = z.object({
  userId: z.int().positive(),
  role: z.enum(Role),
});

export type TokenPayload = z.infer<typeof tokenPayloadSchema>;

// Creates a token
export function signToken(payload: TokenPayload): string {
  const { secret, expiresIn } = getJwtConfig();

  return jwt.sign(payload, secret, {
    algorithm: "HS256",
    // The types only accept values like "1h", "15m", "7d"
    // Process.env gives a plain string, so we tell TypeScript to trust it
    expiresIn: expiresIn as SignOptions["expiresIn"],
  });
}

// Checks the signature, the expiry date and the payload shape
// Throws if anything is wrong: requireAuth will turn that into a 401
export function verifyToken(token: string): TokenPayload {
  const { secret } = getJwtConfig();

  // only accept HS256: never trust the algorithm written in the token header
  const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });

  // Keeps only userId and role (drops iat / exp), throws if they are missing or wrong
  return tokenPayloadSchema.parse(decoded);
}
