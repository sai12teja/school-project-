import { Response } from "express";

export const sendSuccess = (
  res: Response,
  data: unknown,
  message = "OK",
  status = 200,
  pagination?: { page: number; limit: number; total: number }
) => {
  const body: Record<string, unknown> = { success: true, data, message };
  if (pagination) body.pagination = pagination;
  return res.status(status).json(body);
};

export const sendError = (
  res: Response,
  message: string,
  code: string,
  status = 400,
  field?: string
) => {
  return res.status(status).json({
    success: false,
    error: { code, message, ...(field ? { field } : {}) },
  });
};

export const sendCreated = (res: Response, data: unknown, message = "Created") =>
  sendSuccess(res, data, message, 201);

export const sendNoContent = (res: Response) => res.status(204).send();
