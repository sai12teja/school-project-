import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./mentors.service";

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

export const listMentors = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { search } = req.query as Record<string, string>;
  return handle(res, () => service.listMentors({ search, page, limit, offset }));
};

export const createMentor = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createMentor(req.body), "Mentor created", 201);

export const getMentorById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getMentorById(req.params.id));

export const updateMentor = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateMentor(req.params.id, req.body));

export const deleteMentor = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteMentor(req.params.id), "Mentor deleted");

export const getMentorStudents = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getMentorStudents(req.params.id));

export const assignStudent = (req: AuthRequest, res: Response) =>
  handle(res, () => service.assignStudent(req.params.id, req.body), "Student assigned", 201);

export const removeStudent = (req: AuthRequest, res: Response) =>
  handle(res, () => service.removeStudent(req.params.id, req.params.studentId), "Student removed");

export const getMentorSessions = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getMentorSessions(req.params.id));

export const createSession = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createSession(req.params.id, req.body), "Session created", 201);

export const updateSession = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateSession(req.params.sessionId, req.body));

export const getMentorReports = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getMentorReports(req.params.id));
