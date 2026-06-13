import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./library.service";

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

// ── Books ─────────────────────────────────────────────────────────────────────
export const listBooks = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { category, search } = req.query as Record<string, string>;
  const available_only = req.query.available_only === "true";
  return handle(res, () =>
    service.listBooks({ category, search, available_only, page, limit, offset })
  );
};

export const addBook = (req: AuthRequest, res: Response) =>
  handle(res, () => service.addBook(req.body), "Book added", 201);

export const getBookById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getBookById(req.params.id));

export const updateBook = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateBook(req.params.id, req.body));

export const deleteBook = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteBook(req.params.id), "Book deleted");

// ── Issue / Return ────────────────────────────────────────────────────────────
export const issueBook = (req: AuthRequest, res: Response) =>
  handle(res, () => service.issueBook(req.body, req.user!.id), "Book issued", 201);

export const returnBook = (req: AuthRequest, res: Response) =>
  handle(res, () => service.returnBook(req.body.issue_id), "Book returned");

export const listIssuedBooks = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  return handle(res, () => service.listIssuedBooks({ page, limit, offset }));
};

export const getMemberIssues = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getMemberIssues(req.params.memberId));

// ── Fines ─────────────────────────────────────────────────────────────────────
export const listFines = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { paid } = req.query as Record<string, string>;
  return handle(res, () => service.listFines({ paid, page, limit, offset }));
};

export const payFine = (req: AuthRequest, res: Response) =>
  handle(res, () => service.payFine(req.params.issueId), "Fine paid");

// ── Reservations ──────────────────────────────────────────────────────────────
export const listReservations = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  return handle(res, () => service.listReservations({ page, limit, offset }));
};

export const reserveBook = (req: AuthRequest, res: Response) =>
  handle(
    res,
    () => service.reserveBook(req.body.book_id, req.user!.id),
    "Book reserved",
    201
  );
