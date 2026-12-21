import type { Request, Response, NextFunction } from "express";
import type { ZodError, ZodType } from "zod";
import { HttpError } from "../errors/HttpError";

type RequestSchemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

type ValidationDetail = {
  path: string;
  message: string;
};

// Turns zod issues into readable details, bv. {path: "body.title", message"..."}
function toDetails(part: string, error: ZodError): ValidationDetail[] {
  return error.issues.map((issue) => ({
    path: [part, ...issue.path].join("."),
    message: issue.message,
  }));
}

// Builds a middleware that checks the request before the controller runs.
// Usage: router.post("/", validate({body: reciepeSchema}), createRecipe)
export function validate(schemas: RequestSchemas) {
  return (req: Request, res: Response, next: NextFunction) => {
    const details: ValidationDetail[] = [];

    if (schemas.body) {
      //sageParse sturrt {succes, data} of {succes, error}, beter om errors van body, params en query te verzamelen om ze in een keer door te sturen naar de client
      const result = schemas.body.safeParse(req.body);
      if (result.success) {
        req.body = result.data; // result.data terug naar de body om onvoorziene fields te strippen (z.object verwijderd die)
      } else {
        details.push(...toDetails("body", result.error));
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (result.success) {
        req.params = result.data as Request["params"];
      } else {
        details.push(...toDetails("params", result.error));
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (result.success) {
        // req.query is a getter in Express 5 (it cannot be reassigned),
        // so controllers read the validated query from res.locals.query
        res.locals.query = result.data;
      } else {
        details.push(...toDetails("query", result.error));
      }
    }

    if (details.length > 0) {
      next(new HttpError(400, "Validation failed", details));
      return;
    }

    next();
  };
}
