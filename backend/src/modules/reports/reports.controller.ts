import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import * as service from "./reports.service";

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

export const getDashboardKPIs = (_req: AuthRequest, res: Response) =>
  handle(res, () => service.getDashboardKPIs());

export const getAcademicPerformance = (req: AuthRequest, res: Response) => {
  const { class_id, exam_id, academic_year_id } = req.query as Record<string, string>;
  return handle(res, () => service.getAcademicPerformance({ class_id, exam_id, academic_year_id }));
};

export const getAttendanceOverview = (req: AuthRequest, res: Response) => {
  const { from_date, to_date } = req.query as Record<string, string>;
  return handle(res, () => service.getAttendanceOverview({ from_date, to_date }));
};

export const getFinancialSummary = (req: AuthRequest, res: Response) => {
  const { academic_year, month } = req.query as Record<string, string>;
  return handle(res, () => service.getFinancialSummary({ academic_year, month }));
};

export const getEnrollmentTrends = (req: AuthRequest, res: Response) => {
  const { from_year, to_year } = req.query as Record<string, string>;
  return handle(res, () => service.getEnrollmentTrends({ from_year, to_year }));
};

export const getTeacherPerformance = (req: AuthRequest, res: Response) => {
  const { department } = req.query as Record<string, string>;
  return handle(res, () => service.getTeacherPerformance({ department }));
};

export const generateCustomReport = (req: AuthRequest, res: Response) => {
  const { module, fields, from_date, to_date, class_id } = req.body;
  if (!module || !Array.isArray(fields)) {
    return sendError(res, "module and fields[] are required", "VALIDATION_ERROR", 400);
  }
  return handle(res, () =>
    service.generateCustomReport({ module, fields, from_date, to_date, class_id })
  );
};

export const exportReport = (req: AuthRequest, res: Response) => {
  const { type } = req.params;
  const { format = "pdf" } = req.query as Record<string, string>;
  if (!["pdf", "excel"].includes(format)) {
    return sendError(res, "format must be pdf or excel", "VALIDATION_ERROR", 400);
  }
  return handle(res, () => service.exportReport(type, format as "pdf" | "excel"));
};
