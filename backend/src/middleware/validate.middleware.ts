import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { sendError } from "../lib/response";

export const validate =
  (schema: ZodSchema, source: "body" | "query" | "params" = "body") =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const first = result.error.issues[0];
      return sendError(
        res,
        first.message,
        "VALIDATION_ERROR",
        400,
        first.path.join(".")
      );
    }
    req[source] = result.data;
    next();
  };
