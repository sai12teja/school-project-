import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createFeeStructureSchema,
  updateFeeStructureSchema,
  createFeeCategorySchema,
  assignFeeSchema,
  generateInvoicesSchema,
  recordPaymentSchema,
  onlinePaymentSchema,
  verifyPaymentSchema,
  applyDiscountSchema,
} from "./fees.validation";
import * as controller from "./fees.controller";

const router = Router();

// ── Fee Structures ──────────────────────────────────────────────────────────────
router.get(
  "/structures",
  authenticate,
  authorize("admin", "finance"),
  controller.listFeeStructures
);

router.post(
  "/structures",
  authenticate,
  authorize("admin"),
  validate(createFeeStructureSchema),
  controller.createFeeStructure
);

router.put(
  "/structures/:id",
  authenticate,
  authorize("admin"),
  validate(updateFeeStructureSchema),
  controller.updateFeeStructure
);

router.delete(
  "/structures/:id",
  authenticate,
  authorize("admin"),
  controller.deleteFeeStructure
);

// ── Fee Categories ──────────────────────────────────────────────────────────────
router.get(
  "/categories",
  authenticate,
  authorize("admin", "finance"),
  controller.listFeeCategories
);

router.post(
  "/categories",
  authenticate,
  authorize("admin"),
  validate(createFeeCategorySchema),
  controller.createFeeCategory
);

// ── Assign ──────────────────────────────────────────────────────────────────────
router.post(
  "/assign",
  authenticate,
  authorize("admin"),
  validate(assignFeeSchema),
  controller.assignFees
);

// ── Invoices ────────────────────────────────────────────────────────────────────
router.get(
  "/invoices",
  authenticate,
  authorize("admin", "finance", "student", "parent"),
  controller.listInvoices
);

router.post(
  "/invoices/generate",
  authenticate,
  authorize("admin"),
  validate(generateInvoicesSchema),
  controller.generateInvoices
);

router.get(
  "/invoices/student/:studentId",
  authenticate,
  authorize("admin", "finance", "student", "parent"),
  controller.getStudentInvoices
);

router.get(
  "/invoices/:id",
  authenticate,
  authorize("admin", "finance", "student", "parent"),
  controller.getInvoiceById
);

// ── Pay ─────────────────────────────────────────────────────────────────────────
router.post(
  "/pay",
  authenticate,
  authorize("admin", "finance"),
  validate(recordPaymentSchema),
  controller.recordPayment
);

router.post(
  "/pay/online",
  authenticate,
  authorize("admin", "finance", "student", "parent"),
  validate(onlinePaymentSchema),
  controller.initiateOnlinePayment
);

router.post(
  "/pay/verify",
  authenticate,
  authorize("admin", "finance", "student", "parent"),
  validate(verifyPaymentSchema),
  controller.verifyOnlinePayment
);

// ── Payments ────────────────────────────────────────────────────────────────────
router.get(
  "/payments",
  authenticate,
  authorize("admin", "finance"),
  controller.listPayments
);

router.get(
  "/payments/:id/receipt",
  authenticate,
  authorize("admin", "finance", "student", "parent"),
  controller.getPaymentReceipt
);

// ── Dues ────────────────────────────────────────────────────────────────────────
router.get(
  "/dues",
  authenticate,
  authorize("admin", "finance"),
  controller.listDues
);

// ── Reminders ───────────────────────────────────────────────────────────────────
router.post(
  "/reminders",
  authenticate,
  authorize("admin", "finance"),
  controller.sendFeeReminders
);

// ── Concessions ─────────────────────────────────────────────────────────────────
router.post(
  "/concessions",
  authenticate,
  authorize("admin"),
  validate(applyDiscountSchema),
  controller.applyDiscount
);

// ── Reports ─────────────────────────────────────────────────────────────────────
router.get(
  "/report",
  authenticate,
  authorize("admin", "finance"),
  controller.getFinancialReport
);

router.get(
  "/collection-report",
  authenticate,
  authorize("admin", "finance"),
  controller.getCollectionReport
);

export default router;
