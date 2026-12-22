// Reads settings from ENV variables

// A function instead of a const: the value is read when we need it,
// so tests can set process.env.ADMIN_API_KEY before the first call
export function getAdminApiKey() {
  const adminApiKey = process.env.ADMIN_API_KEY;
  if (!adminApiKey) {
    throw new Error("ADMIN_API_KEY is not set.");
  }

  return adminApiKey;
}

// Extra waiting time before a PDF is made, so the "pending" status is visible
export function getPdfDelayMs() {
  const delay = process.env.PDF_DELAY_MS;

  if (!delay) {
    return 3000;
  }

  return Number(delay);
}

export function getRabbitMqUrl(): string {
  return process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5673";
}
