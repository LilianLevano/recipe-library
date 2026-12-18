import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../errors/HttpError";

// Express knows this is an error middleware because it has 4 parameters,
// no _next must stay even though we never call it
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  // Errors we throw on purpose: the status and message are safe to show
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: { status: err.status, message: err.message, details: err.details },
    });

    return;
  }

  // Invalid JSON body: express.json() throws a SyntaxError marked "entity.parse.failed"
  // "entity.parse.failed" to ensure the invalid syntax comes from the user, and not from the server, because a failed JSON.parse also throws a SyntaxError
  if (
    err instanceof SyntaxError &&
    "type" in err &&
    err.type === "entity.parse.failed"
  ) {
    res
      .status(400)
      .json({ error: { status: 400, message: "Invalid JSON body" } });
    return;
  }

  // Anything else is unexpected: log the real error only for the server
  // but only send a generic message to the client to avoid leeking important stuff
  console.error(err);
  res
    .status(500)
    .json({ error: { status: 500, message: "Internal server error" } });
}
