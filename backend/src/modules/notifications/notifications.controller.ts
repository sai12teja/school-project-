import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./notifications.service";

const handle = async (
  res: Response,
  fn: () => Promise<unknown>,
  msg = "OK",
  status = 200
) => {
  try {
    const data = await fn();
    return res.status(status).json({ success: true, data, message: msg });
  } catch (err: any) {
    return sendError(res, err.message ?? "Error", err.code ?? "ERROR", err.status ?? 500);
  }
};

// ── User notifications ────────────────────────────────────────────────────────
export const getUserNotifications = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const userId = req.user!.id;
  return handle(res, () => service.getUserNotifications(userId, { page, limit, offset }));
};

export const markRead = (req: AuthRequest, res: Response) =>
  handle(res, () => service.markRead(req.params.id, req.user!.id));

export const markAllRead = (req: AuthRequest, res: Response) =>
  handle(res, () => service.markAllRead(req.user!.id), "All notifications marked as read");

// ── Send notification ─────────────────────────────────────────────────────────
export const sendNotification = (req: AuthRequest, res: Response) =>
  handle(
    res,
    () => service.sendNotification(req.body, req.user!.id),
    "Notifications sent",
    201
  );

// ── Announcements ─────────────────────────────────────────────────────────────
export const listAnnouncements = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  return handle(res, () => service.listAnnouncements({ page, limit, offset }));
};

export const createAnnouncement = (req: AuthRequest, res: Response) =>
  handle(
    res,
    () => service.createAnnouncement(req.body, req.user!.id),
    "Announcement created",
    201
  );

export const updateAnnouncement = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateAnnouncement(req.params.id, req.body));

export const deleteAnnouncement = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteAnnouncement(req.params.id), "Announcement deleted");

// ── Circulars ─────────────────────────────────────────────────────────────────
export const issueCircular = (req: AuthRequest, res: Response) => {
  const filePath = (req as any).file?.path;
  return handle(
    res,
    () => service.issueCircular(req.body, req.user!.id, filePath),
    "Circular issued",
    201
  );
};

export const listCirculars = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  return handle(res, () => service.listCirculars({ page, limit, offset }));
};

// ── Bulk messaging ────────────────────────────────────────────────────────────
export const sendBulkSMS = (req: AuthRequest, res: Response) => {
  const { phone_numbers, message } = req.body;
  return handle(res, () => service.sendBulkSMS(phone_numbers, message), "SMS queued");
};

export const sendBulkEmail = (req: AuthRequest, res: Response) => {
  const { emails, subject, html } = req.body;
  return handle(res, () => service.sendBulkEmail(emails, subject, html), "Emails sent");
};
