import { response } from "express";
import { HttpError } from "../api/errors/HttpError";
import { getPdfServiceConfig } from "../config";

const PDF_SERVICE_UNAVAILABLE = "PDF service unavailable";

// What the pdf-service sends about a key (in JSON, dates arrive as text)
export type ApiKeyInfo = {
  id: number;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

// Only right after creation: the info plus the raw key
export type NewApiKey = ApiKeyInfo & { key: string };

// Sends one request to the pdf-service, always with the master key in X-API-KEY
async function callPdfService(
  method: string,
  path: string,
  body?: unknown,
): Promise<Response> {
  const config = getPdfServiceConfig();
  const url = `${config.url}${path}`;

  // fetch only sends text: the body object is turned into JSON first
  const jsonBody = body === undefined ? undefined : JSON.stringify(body);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        "X-API-Key": config.apiKey,
        // Without it, express.json() in the pdf-service does not read the body
        "Content-Type": "application/json",
      },
      body: jsonBody,
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    console.error(error);
    throw new HttpError(502, PDF_SERVICE_UNAVAILABLE);
  }

  return response;
}

// A status we did not expect: the problem is between the gateway and the pdf-service,
// not in the admin's request, so the admin gets a 502
function unexpectedStatus(response: Response): HttpError {
  if (response.status === 401 || response.status === 403) {
    console.error(
      "pdf-service refused our key: PDF_SERVICE_API_KEY must equal its ADMIN_API_KEY",
    );
  } else {
    console.error(
      `pdf-service answered with unexpected status ${response.status}`,
    );
  }

  return new HttpError(502, PDF_SERVICE_UNAVAILABLE);
}

// GET /keys on the pdf-service
export async function fetchApiKeys(): Promise<ApiKeyInfo[]> {
  const response = await callPdfService("GET", "/keys");

  if (response.status !== 200) {
    throw unexpectedStatus(response);
  }

  const body = await response.json();
  return body.apiKeys;
}

// POST /keys on the pdf-service
export async function sendCreateApiKey(name: string): Promise<NewApiKey> {
  const response = await callPdfService("POST", "/keys", { name });

  if (response.status !== 201) {
    throw unexpectedStatus(response);
  }

  const body = await response.json();
  return body.apiKey;
}

// DELETE /keys/:id on the pdf-service
export async function sendRevokeApiKey(id: number): Promise<void> {
  const response = await callPdfService("DELETE", `/keys/${id}`);

  // A 204 has no body: we do not call response.json() here
  if (response.status === 404) {
    throw new HttpError(404, "API key not found");
  }

  if (response.status !== 204) {
    throw unexpectedStatus(response);
  }
}
