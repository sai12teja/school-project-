import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./classes.service";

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

export const listClasses = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { academic_year_id, search } = req.query as Record<string, string>;
  return handle(res, () => service.listClasses({ academic_year_id, search, page, limit, offset }));
};

export const createClass = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createClass(req.body), "Class created", 201);

export const getClassById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getClassById(req.params.id));

export const updateClass = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateClass(req.params.id, req.body));

export const deleteClass = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteClass(req.params.id), "Class deleted");

export const listSections = (req: AuthRequest, res: Response) =>
  handle(res, () => service.listSections(req.params.id));

export const addSection = (req: AuthRequest, res: Response) =>
  handle(res, () => service.addSection(req.params.id, req.body), "Section added", 201);

export const listClassSubjects = (req: AuthRequest, res: Response) =>
  handle(res, () => service.listClassSubjects(req.params.id));

export const assignSubjectToClass = (req: AuthRequest, res: Response) => {
  const { subject_id, teacher_id } = req.body;
  return handle(
    res,
    () => service.assignSubjectToClass(req.params.id, subject_id, teacher_id),
    "Subject assigned",
    201
  );
};

export const listAllSubjects = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { search } = req.query as Record<string, string>;
  return handle(res, () => service.listAllSubjects({ search, page, limit, offset }));
};

export const createSubject = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createSubject(req.body), "Subject created", 201);

export const listAcademicYears = (req: AuthRequest, res: Response) =>
  handle(res, () => service.listAcademicYears());

export const createAcademicYear = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createAcademicYear(req.body), "Academic year created", 201);

export const setActiveAcademicYear = (req: AuthRequest, res: Response) =>
  handle(res, () => service.setActiveAcademicYear(req.params.id), "Academic year set as active");
