import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./timetable.service";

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

export const getMasterTimetable = (req: AuthRequest, res: Response) => {
  const { class_id, academic_year_id } = req.query as Record<string, string>;
  return handle(res, () => service.getMasterTimetable({ class_id, academic_year_id }));
};

export const createTimetableEntry = (req: AuthRequest, res: Response) =>
  handle(
    res,
    () => service.createTimetableEntry(req.body, req.user!.id),
    "Timetable entry created",
    201
  );

export const getClassTimetable = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getClassTimetable(req.params.classId));

export const getTeacherTimetable = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getTeacherTimetable(req.params.id));

export const updateTimetableEntry = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateTimetableEntry(req.params.id, req.body));

export const deleteTimetableEntry = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteTimetableEntry(req.params.id), "Timetable entry deleted");

export const autoGenerateTimetable = (req: AuthRequest, res: Response) => {
  const { class_ids, academic_year_id } = req.body;
  return handle(
    res,
    () => service.autoGenerateTimetable(class_ids, academic_year_id),
    "Timetable generated",
    201
  );
};

export const listPeriods = (_req: AuthRequest, res: Response) =>
  handle(res, () => service.listPeriods());

export const createPeriod = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createPeriod(req.body), "Period created", 201);

export const addSubstitution = (req: AuthRequest, res: Response) =>
  handle(
    res,
    () => service.addSubstitution(req.body, req.user!.id),
    "Substitution recorded",
    201
  );

export const listTodaySubstitutions = (_req: AuthRequest, res: Response) =>
  handle(res, () => service.listTodaySubstitutions());
