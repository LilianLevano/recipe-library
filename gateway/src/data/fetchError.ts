import { HttpError } from "../api/errors/HttpError";

// Turns a failed fetch into the right error for the client (504 / 502)
export function toFetchError(error: unknown, serviceName: string): HttpError {
  console.error(error);

  if (error instanceof Error && error.name === "TimeoutError") {
    return new HttpError(504, `${serviceName} took too long to answer`);
  }

  return new HttpError(502, `${serviceName} unavailable`);
}
