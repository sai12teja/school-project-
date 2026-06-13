import { Request, Response } from "express";
import * as AuthService from "./auth.service";
import { sendSuccess, sendCreated, sendError } from "../../lib/response";
import type { AuthRequest } from "../../middleware/auth.middleware";

const handle = async (res: Response, fn: () => Promise<unknown>, successMsg?: string, status = 200) => {
  try {
    const data = await fn();
    return res.status(status).json({ success: true, data, message: successMsg ?? "OK" });
  } catch (err: unknown) {
    const e = err as { status?: number; code?: string; message?: string };
    return sendError(res, e.message ?? "Error", e.code ?? "ERROR", e.status ?? 500);
  }
};

export const register = (req: Request, res: Response) =>
  handle(res, () => AuthService.register(req.body), "User registered", 201);

export const login = (req: Request, res: Response) =>
  handle(res, () => AuthService.login(req.body), "Login successful");

export const logout = (req: AuthRequest, res: Response) =>
  handle(res, async () => {
    await AuthService.logout(req.user!.id, req.body.refresh_token ?? "");
    return null;
  }, "Logged out");

export const refreshToken = (req: Request, res: Response) =>
  handle(res, () => AuthService.refreshAccessToken(req.body.refresh_token), "Token refreshed");

export const forgotPassword = (req: Request, res: Response) =>
  handle(res, async () => { await AuthService.forgotPassword(req.body.email); return null; }, "OTP sent if email exists");

export const verifyOTP = (req: Request, res: Response) =>
  handle(res, () => AuthService.verifyOTP(req.body.email, req.body.code, req.body.purpose), "OTP verified");

export const resetPassword = (req: Request, res: Response) =>
  handle(res, async () => {
    await AuthService.resetPassword(req.body.email, req.body.code, req.body.new_password);
    return null;
  }, "Password reset successful");

export const changePassword = (req: AuthRequest, res: Response) =>
  handle(res, async () => {
    await AuthService.changePassword(req.user!.id, req.body.current_password, req.body.new_password);
    return null;
  }, "Password changed");

export const getMe = (req: AuthRequest, res: Response) =>
  handle(res, () => AuthService.getMe(req.user!.id));

export const sendOTP = (req: Request, res: Response) =>
  handle(res, async () => { await AuthService.forgotPassword(req.body.email); return null; }, "OTP sent");

export const verifyMobile = (req: AuthRequest, res: Response) =>
  handle(res, async () => {
    await AuthService.verifyOTP(req.user!.email, req.body.code, "mobile_verification");
    return null;
  }, "Mobile verified");
