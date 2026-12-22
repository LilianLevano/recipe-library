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

export type PdfServiceConfig = {
  url: string;
  apiKey: string;
};

// Same idea as getJwtConfig(): read when needed, so tests can change the values
export function getPdfServiceConfig(): PdfServiceConfig {
  const apiKey = process.env.PDF_SERVICE_API_KEY;
  if (!apiKey) {
    throw new Error("PDF_SERVICE_API_KEY is not set");
  }

  return {
    url: process.env.PDF_SERVICE_URL || "http://localhost:3002",
    apiKey,
  };
}

export function getRabbitMqUrl(): string {
  return process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5673";
}
