import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import { getPagination } from "../../lib/pagination";
import * as service from "./fees.service";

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

// ── Fee Structures ──────────────────────────────────────────────────────────────
export const listFeeStructures = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { academic_year, category_id } = req.query as Record<string, string>;
  return handle(res, () => service.listFeeStructures({ academic_year, category_id, page, limit, offset }));
};

export const createFeeStructure = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createFeeStructure(req.body), "Fee structure created", 201);

export const updateFeeStructure = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateFeeStructure(req.params.id, req.body));

export const deleteFeeStructure = (req: AuthRequest, res: Response) =>
  handle(res, () => service.deleteFeeStructure(req.params.id), "Fee structure deleted");

// ── Fee Categories ──────────────────────────────────────────────────────────────
export const listFeeCategories = (req: AuthRequest, res: Response) =>
  handle(res, () => service.listFeeCategories());

export const createFeeCategory = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createFeeCategory(req.body), "Fee category created", 201);

// ── Assign Fees ─────────────────────────────────────────────────────────────────
export const assignFees = (req: AuthRequest, res: Response) =>
  handle(res, () => service.assignFees(req.body), "Fees assigned", 201);

// ── Invoices ────────────────────────────────────────────────────────────────────
export const listInvoices = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { student_id, status } = req.query as Record<string, string>;
  return handle(res, () => service.listInvoices({ student_id, status, page, limit, offset }));
};

export const generateInvoices = (req: AuthRequest, res: Response) =>
  handle(res, () => service.generateInvoices(req.body), "Invoices generated", 201);

export const getInvoiceById = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getInvoiceById(req.params.id));

export const getStudentInvoices = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getStudentInvoices(req.params.studentId));

// ── Payments ────────────────────────────────────────────────────────────────────
export const recordPayment = (req: AuthRequest, res: Response) => {
  const receivedBy = req.user!.id;
  return handle(res, () => service.recordPayment(req.body, receivedBy), "Payment recorded", 201);
};

export const initiateOnlinePayment = (req: AuthRequest, res: Response) => {
  const { invoice_id, amount } = req.body;
  return handle(res, () => service.initiateOnlinePayment(invoice_id, amount), "Order created", 201);
};

export const verifyOnlinePayment = (req: AuthRequest, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, invoice_id } = req.body;
  return handle(
    res,
    () => service.verifyOnlinePayment(razorpay_order_id, razorpay_payment_id, razorpay_signature, invoice_id),
    "Payment verified"
  );
};

export const listPayments = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { student_id, method } = req.query as Record<string, string>;
  return handle(res, () => service.listPayments({ student_id, method, page, limit, offset }));
};

export const getPaymentReceipt = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getPaymentReceipt(req.params.id));

// ── Dues ────────────────────────────────────────────────────────────────────────
export const listDues = (req: AuthRequest, res: Response) => {
  const { page, limit, offset } = getPagination(req);
  const { class_id, academic_year } = req.query as Record<string, string>;
  return handle(res, () => service.listDues({ class_id, academic_year, page, limit, offset }));
};

export const sendFeeReminders = (req: AuthRequest, res: Response) => {
  const { class_id, academic_year } = req.body ?? {};
  return handle(res, () => service.sendFeeReminders({ class_id, academic_year }));
};

// ── Concessions ─────────────────────────────────────────────────────────────────
export const applyDiscount = (req: AuthRequest, res: Response) =>
  handle(res, () => service.applyDiscount(req.body));

// ── Reports ─────────────────────────────────────────────────────────────────────
export const getFinancialReport = (req: AuthRequest, res: Response) => {
  const { academic_year } = req.query as Record<string, string>;
  return handle(res, () => service.getFinancialReport(academic_year));
};

export const getCollectionReport = (req: AuthRequest, res: Response) => {
  const { from, to } = req.query as Record<string, string>;
  if (!from || !to) {
    return sendError(res, "from and to query params are required", "VALIDATION_ERROR", 400);
  }
  return handle(res, () => service.getCollectionReport(from, to));
};
