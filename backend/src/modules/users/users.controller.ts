import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError, sendCreated } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./users.service";

const handle = async (
  res: Response,
  fn: () => Promise<unknown>,
  msg?: string,
  status?: number
) => {
  try {
    const data = await fn();
    return res.status(status ?? 200).json({ success: true, data, message: msg ?? "OK" });
  } catch (err: any) {
    return sendError(res, err.message ?? "Error", err.code ?? "ERROR", err.status ?? 500);
  }
};

export const listUsers = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { role, status, search } = req.query as Record<string, string>;
  return handle(res, () => service.listUsers({ role, status, search, page, limit, offset }));
};

export const getUserById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getUserById(req.params.id));

export const createUser = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createUser(req.body), "User created", 201);

export const updateUser = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateUser(req.params.id, req.body));

export const deleteUser = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteUser(req.params.id), "User deleted");

export const changeStatus = (req: AuthRequest, res: Response) =>
  handle(res, () => service.changeStatus(req.params.id, req.body.status));

export const changeRole = (req: AuthRequest, res: Response) =>
  handle(res, () => service.changeRole(req.params.id, req.body.role));

export const uploadAvatar = (req: AuthRequest, res: Response) => {
  const filePath = req.file?.path;
  if (!filePath) {
    return sendError(res, "No file uploaded", "NO_FILE", 400);
  }
  return handle(res, () => service.uploadAvatar(req.params.id, filePath));
};

export const getRoles = (_req: AuthRequest, res: Response) =>
  handle(res, () => Promise.resolve(service.getRoles()));
