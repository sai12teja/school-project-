import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./attendance.service";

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

export const markAttendance = (req: AuthRequest, res: Response) => {
  const markedBy = req.user!.id;
  const { class_id, date, records } = req.body;
  return handle(
    res,
    () => service.markBulkAttendance(class_id, date, records, markedBy),
    "Attendance marked",
    201
  );
};

export const listAttendance = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { class_id, student_id, from_date, to_date } = req.query as Record<string, string>;
  return handle(
    res,
    () => service.listAttendance({ class_id, student_id, from_date, to_date, page, limit, offset })
  );
};

export const getStudentAttendance = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { from_date, to_date, class_id } = req.query as Record<string, string>;
  return handle(
    res,
    () =>
      service.getStudentAttendance(req.params.id, {
        class_id,
        from_date,
        to_date,
        page,
        limit,
        offset,
      })
  );
};

export const updateAttendance = (req: AuthRequest, res: Response) => {
  const updatedBy = req.user!.id;
  return handle(res, () => service.updateAttendance(req.params.id, req.body, updatedBy));
};

export const getDailySheet = (req: AuthRequest, res: Response) => {
  const { date } = req.query as Record<string, string>;
  if (!date) {
    return sendError(res, "date query param is required", "VALIDATION_ERROR", 400);
  }
  return handle(res, () => service.getDailySheet(req.params.classId, date));
};

export const getAttendanceSummary = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getAttendanceSummary(req.params.id));

export const bulkUpload = (req: AuthRequest, res: Response) =>
  handle(res, () => service.bulkUpload(req.body.records ?? req.body), "Bulk upload complete", 201);

export const getAttendanceReport = (req: AuthRequest, res: Response) => {
  const { class_id, from_date, to_date } = req.query as Record<string, string>;
  if (!class_id || !from_date || !to_date) {
    return sendError(
      res,
      "class_id, from_date, and to_date are required",
      "VALIDATION_ERROR",
      400
    );
  }
  return handle(res, () => service.getAttendanceReport(class_id, from_date, to_date));
};

export const createLeaveRequest = (req: AuthRequest, res: Response) => {
  const requesterId = req.user!.id;
  const { requester_type, ...rest } = req.body;
  return handle(
    res,
    () => service.createLeaveRequest(requesterId, requester_type, rest),
    "Leave request created",
    201
  );
};

export const listLeaveRequests = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { status } = req.query as Record<string, string>;
  return handle(res, () => service.listLeaveRequests({ status, page, limit, offset }));
};

export const approveLeaveRequest = (req: AuthRequest, res: Response) => {
  const reviewerId = req.user!.id;
  const { status } = req.body;
  return handle(
    res,
    () => service.approveLeaveRequest(req.params.id, reviewerId, status),
    "Leave request updated"
  );
};

export const markQRAttendance = (req: AuthRequest, res: Response) => {
  const markedBy = req.user!.id;
  const { class_id, date, student_id } = req.body;
  return handle(
    res,
    () => service.markQRAttendance(class_id, date, student_id, markedBy),
    "QR attendance marked",
    201
  );
};

export const getMonthlyReport = (req: AuthRequest, res: Response) => {
  const { class_id, month, year } = req.query as Record<string, string>;
  if (!class_id || !month || !year) {
    return sendError(res, "class_id, month, and year are required", "VALIDATION_ERROR", 400);
  }
  return handle(
    res,
    () => service.getMonthlyReport(class_id, parseInt(month), parseInt(year))
  );
};
