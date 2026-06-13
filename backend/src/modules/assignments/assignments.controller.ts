import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./assignments.service";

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

export const listAssignments = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { class_id, subject_id, teacher_id } = req.query as Record<string, string>;
  return handle(
    res,
    () => service.listAssignments({ class_id, subject_id, teacher_id, page, limit, offset })
  );
};

export const createAssignment = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createAssignment(req.body), "Assignment created", 201);

export const getAssignmentById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getAssignmentById(req.params.id));

export const updateAssignment = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateAssignment(req.params.id, req.body));

export const deleteAssignment = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteAssignment(req.params.id), "Assignment deleted");

export const submitAssignment = (req: AuthRequest, res: Response) => {
  const studentId = req.user!.id;
  const filePath = (req as any).file?.path;
  const { notes } = req.body;
  return handle(
    res,
    () => service.submitAssignment(req.params.id, studentId, filePath, notes),
    "Assignment submitted",
    201
  );
};

export const listSubmissions = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  return handle(
    res,
    () => service.listSubmissions(req.params.id, { page, limit, offset })
  );
};

export const gradeSubmission = (req: AuthRequest, res: Response) =>
  handle(
    res,
    () => service.gradeSubmission(req.params.submissionId, req.body, req.user!.id),
    "Submission graded"
  );

export const getStudentAssignments = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const studentId = req.params.studentId ?? req.user!.id;
  return handle(
    res,
    () => service.getStudentAssignments(studentId, { page, limit, offset })
  );
};
