// Reads settings from environment variables:
// .env in dev, real env vars in docker

export type JwtConfig = {
  secret: string;
  expiresIn: string;
};

// A function instead of a constant: the value are read when we need them,
// so tests van set process.env.JWT_SECRET before the first call
export function getJwtConfig(): JwtConfig {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }

  return {
    secret,
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  };
}
