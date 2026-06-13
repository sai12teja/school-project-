import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./students.service";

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

export const listStudents = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { class_id, status, search } = req.query as Record<string, string>;
  return handle(res, () => service.listStudents({ class_id, status, search, page, limit, offset }));
};

export const createStudent = (req: AuthRequest, res: Response) => {
  const { user_id, ...rest } = req.body;
  const userId = user_id ?? req.user?.id;
  if (!userId) {
    return sendError(res, "user_id is required", "VALIDATION_ERROR", 400);
  }
  return handle(res, () => service.createStudent(userId, rest), "Student created", 201);
};

export const getStudentById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getStudentById(req.params.id));

export const updateStudent = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateStudent(req.params.id, req.body));

export const deleteStudent = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteStudent(req.params.id), "Student deleted");

export const getAcademicHistory = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getAcademicHistory(req.params.id));

export const listDocuments = (req: AuthRequest, res: Response) =>
  handle(res, () => service.listDocuments(req.params.id));

export const uploadDocument = (req: AuthRequest, res: Response) => {
  const filePath = req.file?.path;
  if (!filePath) {
    return sendError(res, "No file uploaded", "NO_FILE", 400);
  }
  const { doc_type } = req.body;
  if (!doc_type) {
    return sendError(res, "doc_type is required", "VALIDATION_ERROR", 400);
  }
  const uploaderId = req.user?.id ?? "";
  return handle(
    res,
    () => service.uploadDocument(req.params.id, uploaderId, doc_type, filePath),
    "Document uploaded",
    201
  );
};

export const promoteStudent = (req: AuthRequest, res: Response) => {
  const adminId = req.user?.id ?? "";
  const { new_class_id, academic_year } = req.body;
  return handle(
    res,
    () => service.promoteStudent(req.params.id, new_class_id, academic_year, adminId)
  );
};

export const getGuardians = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getGuardians(req.params.id));

export const addGuardian = (req: AuthRequest, res: Response) =>
  handle(res, () => service.addGuardian(req.params.id, req.body), "Guardian added", 201);

export const exportStudents = (req: AuthRequest, res: Response) => {
  const { class_id, status, search } = req.query as Record<string, string>;
  return handle(res, () => service.exportStudents({ class_id, status, search }));
};

export const generateIdCard = (req: AuthRequest, res: Response) =>
  handle(res, () => service.generateIdCard(req.params.id));
