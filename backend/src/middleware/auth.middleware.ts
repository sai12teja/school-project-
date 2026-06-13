import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/jwt";
import { sendError } from "../lib/response";

export interface AuthRequest extends Request {
  user?: { id: string; role: string; email: string };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return sendError(res, "Missing or invalid authorization header", "UNAUTHORIZED", 401);
  }
  try {
    const token = header.split(" ")[1];
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role, email: payload.email };
    next();
  } catch {
    return sendError(res, "Invalid or expired token", "UNAUTHORIZED", 401);
  }
};

export const authorize = (...roles: string[]) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(res, "Insufficient permissions", "FORBIDDEN", 403);
    }
    next();
  };
