import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./exams.service";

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

// Exams
export const listExams = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { type, status, academic_year_id } = req.query as Record<string, string>;
  return handle(res, () => service.listExams({ type, status, academic_year_id, page, limit, offset }));
};

export const createExam = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createExam(req.body), "Exam created", 201);

export const getExamById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getExamById(req.params.id));

export const updateExam = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateExam(req.params.id, req.body));

export const deleteExam = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteExam(req.params.id), "Exam cancelled");

// Timetable
export const getExamTimetable = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getExamTimetable(req.params.id));

export const setExamTimetable = (req: AuthRequest, res: Response) =>
  handle(res, () => service.setExamTimetable(req.params.id, req.body), "Timetable set");

// Seating
export const getSeating = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getSeating(req.params.id));

export const generateSeating = (req: AuthRequest, res: Response) => {
  const { hall_capacity } = req.body ?? {};
  return handle(res, () => service.generateSeating(req.params.id, hall_capacity), "Seating generated", 201);
};

// Marks
export const enterMarks = (req: AuthRequest, res: Response) => {
  const enteredBy = req.user!.id;
  return handle(res, () => service.enterMarks(req.params.id, req.body, enteredBy), "Marks entered", 201);
};

export const getMarks = (req: AuthRequest, res: Response) => {
  const { class_id, subject_id } = req.query as Record<string, string>;
  return handle(res, () => service.getMarks(req.params.id, { class_id, subject_id }));
};

export const updateMark = (req: AuthRequest, res: Response) => {
  const updatedBy = req.user!.id;
  return handle(res, () => service.updateMark(req.params.markId, req.body, updatedBy));
};

// Results
export const computeResults = (req: AuthRequest, res: Response) =>
  handle(res, () => service.computeResults(req.params.id), "Results computed");

export const getStudentResults = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getStudentResults(req.params.studentId));

export const getResultReportCard = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getResultReportCard(req.params.resultId));

export const getClassResults = (req: AuthRequest, res: Response) => {
  const { exam_id } = req.query as Record<string, string>;
  return handle(res, () => service.getClassResults(req.params.classId, exam_id));
};

// Grade Schemes
export const listGradeSchemes = (req: AuthRequest, res: Response) =>
  handle(res, () => service.listGradeSchemes());

export const createGradeScheme = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createGradeScheme(req.body), "Grade scheme created", 201);
