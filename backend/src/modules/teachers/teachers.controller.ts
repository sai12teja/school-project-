import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./teachers.service";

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

export const listTeachers = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { search, department } = req.query as Record<string, string>;
  return handle(res, () => service.listTeachers({ search, department, page, limit, offset }));
};

export const createTeacher = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createTeacher(req.body), "Teacher created", 201);

export const getTeacherById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getTeacherById(req.params.id));

export const updateTeacher = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateTeacher(req.params.id, req.body));

export const deleteTeacher = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteTeacher(req.params.id), "Teacher deleted");

export const getTeacherSubjects = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getTeacherSubjects(req.params.id));

export const assignSubject = (req: AuthRequest, res: Response) =>
  handle(res, () => service.assignSubject(req.params.id, req.body), "Subject assigned", 201);

export const removeSubject = (req: AuthRequest, res: Response) =>
  handle(res, () => service.removeSubject(req.params.id, req.params.sid), "Subject removed");

export const getTeacherTimetable = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getTeacherTimetable(req.params.id));

export const getTeacherLeaves = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getTeacherLeaves(req.params.id));

export const requestLeave = (req: AuthRequest, res: Response) =>
  handle(res, () => service.requestLeave(req.params.id, req.body), "Leave requested", 201);

export const getTeacherPerformance = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getTeacherPerformance(req.params.id));
