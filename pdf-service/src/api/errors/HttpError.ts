// An error that already knows which HTTP status to send back.
// throw it anywhere (bv. new HttpError(404, "Recipe not found"))
export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}
