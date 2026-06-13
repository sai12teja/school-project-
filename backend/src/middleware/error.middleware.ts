import { Request, Response, NextFunction } from "express";
import { sendError } from "../lib/response";

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error(err);
  return sendError(res, "An unexpected error occurred", "INTERNAL_SERVER_ERROR", 500);
};

export const notFound = (_req: Request, res: Response) =>
  sendError(res, "Route not found", "NOT_FOUND", 404);
